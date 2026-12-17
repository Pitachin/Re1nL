"""Simulate how support changes a person's choice of action.

Run this module with Python to reproduce the examples in Section 5.3
and Chapters 6 and 8. Matplotlib is optional and saves the figure.
"""

import math
import random

random.seed(7)

# 五种办法：0 什么也不做  1 私下找对方谈  2 找朋友诉苦  3 发朋友圈  4 发朋友圈并指控
BASE = [0, 0.5, 0.1, -0.2, -0.4]       # 天性：本来有多想用这个办法
# 每种办法用到哪几个账户：0 诉说  1 公开  2 指控
USES = [[], [], [0], [0, 1], [0, 1, 2]]
ALPHA = 0.1                            # 学习快慢
TEMPERATURE = 0.25                     # 越大，人越随性


def balance(account, action):
    """Return the sum of the account entries used by action.

    >>> balance([0.2, 0.3, 0.4], 3)
    0.5
    """
    total = 0
    for k in USES[action]:
        total += account[k]
    return total


def update(account, action, support):
    """Update the account entries used by action in place.

    Add the same fraction of the prediction error to every active entry.
    The prediction error is support minus the combined balance.
    """
    surprise = support - balance(account, action)
    for k in USES[action]:
        account[k] += ALPHA * surprise


def probabilities(account, base=BASE):
    """Return the softmax probabilities of the five available actions.

    An action's score is its baseline preference plus the balances of
    the accounts that it uses.
    """
    score = [math.exp((base[a] + balance(account, a)) / TEMPERATURE) for a in range(5)]
    total = sum(score)
    return [s / total for s in score]


def chance_public(account):
    """Return the probability of choosing either public action."""
    p = probabilities(account)
    return p[3] + p[4]


# ---------- 5.3 节：一个赞，三等分 ----------
def split_the_like():
    """Print the final account balances under two support schedules."""
    account = [0, 0, 0]
    for i in range(400):
        update(account, 4, 1)                     # 只在「公开并指控」时给赞
    print("只在公开指控时给赞：", [round(x, 3) for x in account])

    account = [0, 0, 0]
    for i in range(4000):
        update(account, 2 if i % 2 == 0 else 4, 1)  # 私下诉苦也给同样的赞
    print("私下诉苦也给赞：　　", [round(x, 3) for x in account])


# ---------- 第六章：今天能少发几条 ----------
def posts_today(support):
    """Return the expected number of posts across ten opportunities.

    support is 1 when the person receives support and 0 otherwise.
    """
    distress = 1
    total = 0
    for i in range(10):
        total += 1 / (1 + math.exp(-4 * (distress - 0.6)))
        distress *= 0.9 - 0.5 * support
    return total


# ---------- 第八章：四批朋友 ----------
def friend_supports(style, action, is_true):
    """Return 1 if the friend offers support this time, and 0 otherwise.

    If style permits support for action and is_true, the friend offers it
    with probability 0.9.
    """
    if style == "放假":
        ok = False
    elif style == "只赞公开":
        ok = action >= 3
    elif style == "在哪儿说都陪":
        ok = action >= 2
    else:                                         # 先问再赞
        ok = action >= 3 and is_true
    return 1 if ok and random.random() < 0.9 else 0


def live_200_events(style, people=4000, events=200):
    """Return two public posting probability curves for the given style.

    Average over people simulated individuals and record the probability
    before each event. Keep separate accounts for true and false events.
    """
    curve_true = [0] * events
    curve_false = [0] * events
    for person in range(people):
        account = {True: [0, 0, 0], False: [0, 0, 0]}    # 真事、假事分开记账
        now_true = now_false = chance_public(account[True])
        for t in range(events):
            curve_true[t] += now_true / people
            curve_false[t] += now_false / people

            is_true = random.random() < 0.5
            mine = account[is_true]
            action = random.choices(range(5), weights=probabilities(mine))[0]
            update(mine, action, friend_supports(style, action, is_true))

            if is_true:
                now_true = chance_public(mine)
            else:
                now_false = chance_public(mine)
    return curve_true, curve_false


# ---------- 开始做实验 ----------
if __name__ == "__main__":
    print("【5.3】三个账户：诉说、公开、指控")
    split_the_like()

    print("\n【第六章】十次机会里平均发几条")
    print(f"没有支持 {posts_today(0):.1f} 条，有支持 {posts_today(1):.1f} 条")

    print("\n【8.3】第一次公开指控以后，下次公开的概率")
    for support in [0, 1]:
        account = [0, 0, 0]
        update(account, 4, support)
        print("得到支持" if support else "没有支持", f"{chance_public(account):.1%}")

    print("\n【8.1】经历 200 件事以后，选择公开的概率")
    curves = {}
    for style in ["放假", "只赞公开", "在哪儿说都陪", "先问再赞"]:
        t, f = live_200_events(style)
        curves[style] = (t, f)
        print(f"{style}\t事情属实 {t[-1]:.1%}\t不属实 {f[-1]:.1%}")

    try:
        import matplotlib.pyplot as plt
        plt.rcParams["font.sans-serif"] = ["PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Arial Unicode MS"]
        for style in ["放假", "只赞公开", "在哪儿说都陪"]:
            t, f = curves[style]
            plt.plot([50 * (x + y) for x, y in zip(t, f)], label=style)
        plt.plot([100 * x for x in curves["先问再赞"][0]], linestyle="--", label="先问再赞，属实")
        plt.plot([100 * x for x in curves["先问再赞"][1]], linestyle=":", label="先问再赞，不属实")
        plt.xlabel("经历过的私人矛盾（件）")
        plt.ylabel("选择公开的概率（%）")
        plt.legend()
        plt.savefig("图5.png", dpi=150)
        print("图 5 已保存")
    except ImportError:
        print("没有安装 matplotlib，跳过画图")
