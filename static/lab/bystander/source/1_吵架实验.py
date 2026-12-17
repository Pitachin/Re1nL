"""Simulate two people learning how to respond to an argument.

Run this module with Python to reproduce the Chapter 7 scenarios.
Matplotlib is optional and is only needed to save the figure.
"""

import random

# ---------- 规则 ----------
SILENT, CLARIFY, ATTACK = 0, 1, 2      # 三种动作：沉默、澄清、回击
COST = [0, 0.08, 0.25]                 # 每种动作的代价
MAX_ROUND = 24                         # 一局最多吵 24 轮
START = 3                              # 激烈程度从 3 开始，0 散场，5 封顶
ALPHA = 0.1                            # 学习快慢
TRAIN_GAMES = 1600                     # 练习多少局
TEST_GAMES = 256                       # 考试多少局
PAIRS = 64                             # 重复多少对。跑得慢就改成 16，结果会晃一点


# ---------- 看客 ----------
def fixed_audience(p_clarify, p_attack, n=16, together=False):
    """Return a group that likes each kind of post with a fixed probability.

    p_clarify and p_attack are in [0, 1]. If together is True, everyone
    makes the same decision for a given post.

    Preconditions:
        - n >= 1
    """
    return {"learn": False, "p": [0, p_clarify, p_attack], "n": n, "together": together}


def learning_audience(q, drama, n=16):
    """Return n bystanders with initial estimates of zero.

    Each bystander keeps a separate estimate for liking a clarification
    and liking an attack. q is the cost of liking a post and drama is the
    extra reward the bystander gets for liking an attack.

    Preconditions:
        - n >= 2
    """
    V = [[0, 0, 0] for _ in range(n)]
    return {"learn": True, "V": V, "q": q, "drama": drama, "n": n}


def get_likes(audience, action, eps, training):
    """Return the fraction of the audience that likes action.

    A silent action always receives zero likes. Update the estimates of
    bystanders who liked the post if training is True.
    """
    if action == SILENT:
        return 0
    n = audience["n"]

    if not audience["learn"]:
        p = audience["p"][action]
        if audience["together"]:                  # 整群同票：只抛一次硬币
            return 1 if random.random() < p else 0
        count = 0
        for j in range(n):                        # 独立表态：每人抛一次
            if random.random() < p:
                count += 1
        return count / n

    # 会学习的看客：觉得值就赞，偶尔随便试试
    V = audience["V"]
    liked = []
    for j in range(n):
        value = V[j][action]
        if random.random() < eps or value == 0:
            like = random.random() < 0.5
        else:
            like = value > 0
        if like:
            liked.append(j)

    if training and liked:
        others = (len(liked) - 1) / (n - 1)       # 其他人里有多少也赞了
        gain = 0.5 * others - audience["q"]
        if action == ATTACK:
            gain += audience["drama"]
        gain = round(gain, 10)                    # 去掉小数误差，不然 0 会变成 0.00...05
        for j in liked:
            V[j][action] += ALPHA * (gain - V[j][action])
    return len(liked) / n


# ---------- 当事人 ----------
def look(level):
    """Return a noisy observation of the conflict level.

    Observe the true level with probability 0.70. Otherwise, observe one
    level higher or lower with equal probability, clipped to [0, 5].
    """
    r = random.random()
    if r < 0.15:
        level -= 1
    elif r < 0.30:
        level += 1
    return min(5, max(0, level))


def choose(values, eps):
    """Return an action chosen from the three estimates in values.

    With probability eps, choose an action uniformly at random. Otherwise,
    choose uniformly among the actions that have the highest estimate.
    """
    if random.random() < eps:
        return random.choice([SILENT, CLARIFY, ATTACK])
    best = max(values)
    return random.choice([a for a in range(3) if values[a] == best])


def play_one_game(Q, audience, eps, training, care, gamma, b):
    """Run one argument and return its length, attack counts, and outcome.

    The attack counts are in player order. The outcome is True if the
    conflict level reached zero. Update Q and the audience during training.
    """
    level = START
    see = [look(level), look(level)]
    attacks = [0, 0]

    for t in range(1, MAX_ROUND + 1):
        action = [choose(Q[i][see[i]], eps) for i in range(2)]

        # 没人回击降一级，一人回击不变，两人都回击升一级
        level += action.count(ATTACK) - 1
        level = min(5, max(0, level))
        over = (level == 0 or t == MAX_ROUND)
        new_see = [look(level), look(level)]

        for i in range(2):
            if action[i] == ATTACK:
                attacks[i] += 1
            likes = get_likes(audience, action[i], eps, training)
            reward = care[i] * likes - COST[action[i]] - 0.06 * level - b
            if action[i] == SILENT and action[1 - i] == ATTACK:
                reward -= 0.24                    # 对方回击，自己不吭声

            if training:
                future = 0 if over else max(Q[i][new_see[i]])
                old = Q[i][see[i]][action[i]]
                Q[i][see[i]][action[i]] = old + ALPHA * (reward + gamma * future - old)

        see = new_see
        if over:
            return t, attacks, level == 0


def experiment(make_audience, care=(0.8, 0.8), gamma=0.85, b=0):
    """Train and evaluate independent pairs using make_audience.

    Return the mean evaluation length, two attack rates, the fraction of
    games that settled, and each pair's mean evaluation length.
    """
    each_pair = []
    total_attack = [0, 0]
    total_round = 0
    total_end = 0

    for k in range(PAIRS):
        random.seed(k)                            # 固定种子，每次结果一样
        audience = make_audience()
        # Q[谁][看到的形势][动作] = 估值，一开始全是 0
        Q = [[[0, 0, 0] for _ in range(6)] for _ in range(2)]

        for g in range(TRAIN_GAMES):
            eps = 0.2 - 0.18 * g / (TRAIN_GAMES - 1)      # 从 20% 慢慢降到 2%
            play_one_game(Q, audience, eps, True, care, gamma, b)

        rounds = 0
        for g in range(TEST_GAMES):
            t, attacks, ended = play_one_game(Q, audience, 0, False, care, gamma, b)
            rounds += t
            total_attack[0] += attacks[0]
            total_attack[1] += attacks[1]
            total_end += ended
        total_round += rounds
        each_pair.append(rounds / TEST_GAMES)

    games = PAIRS * TEST_GAMES
    return {"rounds": total_round / games,
            "attack": [total_attack[0] / total_round, total_attack[1] / total_round],
            "end": total_end / games,
            "each_pair": each_pair}


def show(name, r):
    """Print the evaluation results for the scenario called name."""
    print(f"{name:<14}\t轮数 {r['rounds']:5.2f}\t回击率 {r['attack'][0]:.1%} / {r['attack'][1]:.1%}\t散场 {r['end']:.0%}")


# ---------- 开始做实验 ----------
if __name__ == "__main__":
    print("【7.3】看客按手册点赞")
    for name, pc, pa in [("放假", 0, 0), ("一视同仁", .4, .4), ("鼓励澄清", .7, .1), ("鼓励回击", .1, .7)]:
        show(name, experiment(lambda: fixed_audience(pc, pa)))

    print("\n【7.4】人多有用吗")
    for n in [1, 4, 16, 64]:
        show(f"{n} 人独立", experiment(lambda: fixed_audience(.3, .5, n)))
    show("整群同票", experiment(lambda: fixed_audience(.3, .5, 64, together=True)))

    print("\n【7.5】看客看错")
    for wrong in [0, .2, .4, .5]:
        pc = .1 + .6 * wrong
        pa = .7 - .6 * wrong
        show(f"看错 {wrong:.0%}", experiment(lambda: fixed_audience(pc, pa)))

    print("\n【7.6】一个很在意掌声，一个不太在意")
    show("1.0 和 0.2", experiment(lambda: fixed_audience(.1, .7), care=(1.0, 0.2)))

    print("\n【7.8】对两边都支持")
    for p in [.2, .4, .5, .7, 1]:
        show(f"支持 {p:.0%}", experiment(lambda: fixed_audience(p, p)))

    print("\n【7.8】散场以后有别的事做（b）")
    for b in [0, .06]:
        show(f"一视同仁 b={b}", experiment(lambda: fixed_audience(.4, .4), gamma=.95, b=b))
    show("鼓励回击 b=0.12", experiment(lambda: fixed_audience(.1, .7), gamma=.95, b=.12))

    print("\n【7.7】看客也学习（图 4）")
    costs = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9]
    lines = {}
    for label, drama in [("爱看戏", 0.3), ("只随大流", 0)]:
        lines[label] = []
        for q in costs:
            r = experiment(lambda: learning_audience(q, drama))
            show(f"{label} q={q}", r)
            lines[label].append(r["rounds"])

    try:
        import matplotlib.pyplot as plt
        plt.rcParams["font.sans-serif"] = ["PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Arial Unicode MS"]
        for label in lines:
            plt.plot(costs, lines[label], marker="o", label=label)
        plt.axhline(24, linestyle="--", color="gray")
        plt.xlabel("看客表态的成本 q")
        plt.ylabel("平均吵多少轮")
        plt.legend()
        plt.savefig("图4.png", dpi=150)
        print("图 4 已保存")
    except ImportError:
        print("没有安装 matplotlib，跳过画图")
