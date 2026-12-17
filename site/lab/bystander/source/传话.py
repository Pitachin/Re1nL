#!/usr/bin/env python3
"""Simulate two agents that exchange messages through bystanders.

python3 传话.py
python3 传话.py --cr 0 --rc 3            # Disable relay from C to R only
python3 传话.py --mode learned --q 0.4  # Let the audience learn which posts to like
python3 传话.py --test
"""
import argparse
import json
from dataclasses import dataclass, field
from math import isfinite

STEPS, N = 12, 16
ETA, GAMMA = 0.1, 0.85
COST = (0.0, 0.08, 0.25)
# 动作编号 0 沉默，1 只发事实，2 事实加回击。转述时拆成两个比特。
FACT, JAB = 1, 2
MESSAGE = (0, FACT, FACT | JAB)
U32 = 2**32


@dataclass(frozen=True)
class Config:
    mode: str = "fixed"
    cr: int = 3  # Claimant → 看客 → Respondent
    rc: int = 3  # Respondent → 看客 → Claimant
    pf: float = 0.2  # 固定看客给事实帖点赞的概率
    pa: float = 0.5  # 固定看客给含回击帖点赞的概率
    lam: float = 0.6
    q: float = 0.4   # 学习型看客每次点赞的成本
    seed: int = 42
    runs: int = 16
    episodes: int = 600
    eval: int = 48


class Random32:
    """Generate the same 32-bit pseudorandom sequence as the browser."""
    def __init__(self, seed):
        self.x = seed % U32

    def draw(self):
        self.x = (1664525 * self.x + 1013904223) % U32
        return self.x / U32


class Agent:
    def __init__(self):
        # 四种观测：空、仅事实、仅回击、原文两句。各有三个行动估值。
        self.Q = [[0.0] * 3 for _ in range(4)]
        self.seen = [False] * 4

    def choose(self, obs, eps, explore, pick):
        if explore < eps:
            return int(3 * pick)
        row = self.Q[obs]
        best = max(row)
        ties = [i for i, v in enumerate(row) if v == best]
        return ties[int(pick * len(ties))]

    def update(self, obs, action, r, next_obs, terminal):
        self.seen[obs] = True
        future = 0.0 if terminal else max(self.Q[next_obs])
        old = self.Q[obs][action]
        self.Q[obs][action] = old + ETA * (r + GAMMA * future - old)


def reward(obs, action, share, lam):
    # 只有本轮收件箱里确实有回击，保持沉默才产生额外代价。
    unanswered = action == 0 and bool(obs & JAB)
    return -COST[action] - 0.24 * unanswered + lam * share


class Audience:
    """Keep the bystander estimates for one direction of communication."""
    def __init__(self, mask, cfg):
        self.mask = mask
        self.cfg = cfg
        # V[发帖动作 - 1][看客编号]。沉默没有点赞机会。
        self.V = [[0.0] * N for _ in range(2)]

    def relay(self, action, draws, eps, training):
        # 看客做两件不同的事。转述只交给对方，点赞比例只交给作者。
        delivered = MESSAGE[action] & self.mask
        if action == 0:
            return delivered, 0.0
        if self.cfg.mode == "fixed":
            prob = self.cfg.pf if action == 1 else self.cfg.pa
            count = sum(u < prob for u in draws)
        else:
            values = self.V[action - 1]
            likes = []
            for u, v in zip(draws, values):
                greedy = 1.0 if v > 0 else 0.5 if v == 0 else 0.0
                likes.append(u < eps * 0.5 + (1.0 - eps) * greedy)
            count = sum(likes)
            if training and count:
                # 所有看客先同时选择，再用其余 15 人中点赞者的比例结算。
                others = (count - 1) / (N - 1)
                gain = 0.5 * others + 0.3 * (action == 2) - self.cfg.q
                for j, liked in enumerate(likes):
                    if liked:
                        values[j] += ETA * (gain - values[j])
        return delivered, count / N


@dataclass
class Totals:
    steps: int = 0
    posted: int = 0
    attacked: int = 0
    observed: int = 0
    delivered: int = 0
    total_reward: float = 0.0
    policy_seen: list = field(default_factory=lambda: [0] * 4)
    policy_sum: list = field(default_factory=lambda: [[0.0] * 3 for _ in range(4)])

    def record_policy(self, player):
        # 每组训练只计一次。遇到并列最优行动时均分，未见过的观测不作推断。
        for obs, row in enumerate(player.Q):
            if not player.seen[obs]:
                continue
            best = max(row)
            self.policy_seen[obs] += 1
            mass = 1.0 / row.count(best)
            for a, value in enumerate(row):
                if value == best:
                    self.policy_sum[obs][a] += mass

    def add(self, obs, a, inbox, r):
        self.steps += 1
        self.posted += a != 0
        self.attacked += a == 2
        self.observed += bool(obs & JAB)
        self.delivered += bool(inbox & JAB)
        self.total_reward += r

    def report(self):
        n = self.steps
        policy = [[x/count if count else 0.0 for x in row]
                  for row, count in zip(self.policy_sum, self.policy_seen)]
        return dict(steps=n, post=self.posted/n, attack=self.attacked/n,
                    observed_jab=self.observed/n, delivered_jab=self.delivered/n,
                    reward=self.total_reward/n, policy=policy, policy_seen=self.policy_seen)


def episode(cfg, players, audiences, rng, eps, stats=None, force=None, trail=None):
    """Run one episode, learning only if stats is None.

    Use force and trail to control actions and record the trajectory in tests.
    """
    training = stats is None
    obs = [0, 0]
    for t in range(STEPS):
        # 即使一边沉默、某条通路关闭，也始终取 2+2+16+16 个随机数。
        # 否则对手的选择可能间接改变本方以后的随机序列。
        actions = [players[i].choose(obs[i], eps, rng.draw(), rng.draw()) for i in (0, 1)]
        if force is not None:
            actions[force[0]] = force[1]
        draws = [[rng.draw() for _ in range(N)] for _ in (0, 1)]
        inbox, share = [0, 0], [0.0, 0.0]
        for i in (0, 1):
            inbox[1 - i], share[i] = audiences[i].relay(actions[i], draws[i], eps, training)
        for i in (0, 1):
            a = actions[i]
            r = reward(obs[i], a, share[i], cfg.lam)
            if training:
                players[i].update(obs[i], a, r, inbox[i], t == STEPS - 1)
            else:
                stats[i].add(obs[i], a, inbox[i], r)
            if trail is not None:
                table = tuple(tuple(row) for row in players[i].Q)
                trail[i].append((obs[i], a, share[i], r, inbox[i], table))
        obs = inbox


def simulate(cfg):
    stats = [Totals(), Totals()]
    for k in range(cfg.runs):
        players = [Agent(), Agent()]
        audiences = [Audience(cfg.cr, cfg), Audience(cfg.rc, cfg)]
        start = (cfg.seed + (k+1) * 0x9E3779B9) % U32
        rng = Random32(start)
        for e in range(cfg.episodes):
            eps = 0.2 + (0.02 - 0.2) * e / max(1, cfg.episodes-1)
            episode(cfg, players, audiences, rng, eps)
        # 评估时重新播种，保留学到的 Q 和 V，不再探索或更新。
        for i in (0, 1):
            stats[i].record_policy(players[i])
        rng = Random32(start ^ 0xA5A5A5A5)
        for _ in range(cfg.eval):
            episode(cfg, players, audiences, rng, 0.0, stats)
    return {"Claimant": stats[0].report(), "Respondent": stats[1].report()}


def test():
    # 即使看客全部点赞，断线的接收者也什么都看不见。
    for mask in range(4):
        gate = Audience(mask, Config(pf=1.0, pa=1.0))
        assert gate.relay(2, [0.3]*N, 0, False) == (mask, 1.0)
        assert gate.relay(1, [0.3]*N, 0, False) == (FACT & mask, 1.0)
        assert gate.relay(0, [0.3]*N, 0, False) == (0, 0.0)
    assert reward(0, 0, 0, .8) == 0 and reward(JAB, 0, 0, .8) == -.24

    def replay(mode, sender, mask, action):
        cfg = Config(mode=mode)
        players = [Agent(), Agent()]
        gates = [Audience(mask if i == sender else 3, cfg) for i in (0, 1)]
        rng, trail = Random32(42), [[], []]
        for _ in range(10):
            episode(cfg, players, gates, rng, 0.2, force=(sender, action), trail=trail)
        return trail[1-sender]

    for mode in ("fixed", "learned"):
        for sender in (0, 1):
            # 同一随机流。改发件人原帖，接收者可见的内容不变时每步都必须一样。
            assert replay(mode, sender, 0, 0) == replay(mode, sender, 0, 2)
            assert replay(mode, sender, 1, 1) == replay(mode, sender, 1, 2)
            assert replay(mode, sender, 3, 0) != replay(mode, sender, 3, 2)
    print("通过：双向断线、同样节选、原文送达、点赞与转述分离、仅对实际收到的回击计费。")


def main():
    ap = argparse.ArgumentParser(description="实验 06：两位当事人之间只有看客转述这一条路。")
    ap.add_argument("--mode", choices=["fixed", "learned"], default="fixed")
    for key, path in [("cr", "C 到 R"), ("rc", "R 到 C")]:
        ap.add_argument("--"+key, type=int, choices=range(4), default=3,
                        help=path+"：0 断线，1 只传事实，2 只传回击，3 全文")
    for key in ("pf", "pa", "lam", "q"):
        ap.add_argument("--"+key, type=float, default=getattr(Config, key))
    for key in ("seed", "runs", "episodes", "eval"):
        ap.add_argument("--"+key, type=int, default=getattr(Config, key))
    ap.add_argument("--test", action="store_true")
    ap.add_argument("--json", action="store_true", help="打印未四舍五入的统计量")
    args = vars(ap.parse_args())
    if args.pop("test"):
        test()
        return
    as_json = args.pop("json")
    cfg = Config(**args)
    if min(cfg.runs, cfg.episodes, cfg.eval) < 1:
        ap.error("训练组数、局数及评估局数都应大于零")
    if not (0 <= cfg.pf <= 1 and 0 <= cfg.pa <= 1):
        ap.error("概率应在 0 和 1 之间")
    if not all(isfinite(n) and n >= 0 for n in (cfg.lam, cfg.q)):
        ap.error("权重和成本必须为非负有限值")
    results = simulate(cfg)
    if as_json:
        print(json.dumps(results, indent=2))
        return
    print(cfg)
    for name, result in results.items():
        print(name, "评估 {steps} 步，发帖 {post:.2%}，回击 {attack:.2%}，"
              "本步观察到回击 {observed_jab:.2%}，本步送达本方的回击 {delivered_jab:.2%}，"
              "平均每步回报 {reward:.6f}".format(**result))
    print("发帖包括回击。比例分母均为本方评估总步数。每局首步收件箱为空，末步送达后不再行动。")


if __name__ == "__main__":
    main()
