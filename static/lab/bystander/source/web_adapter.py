"""Expose the two standalone experiments to the browser worker."""
import importlib.util
import json
from pathlib import Path


def load_module(name: str, filename: str):
    """Load one of the standalone Python modules without running its CLI."""
    filename = Path(__file__).with_name(filename)
    spec = importlib.util.spec_from_file_location(name, filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


conflict = load_module("conflict", "1_吵架实验.py")
accounts = load_module("accounts", "2_记账实验.py")


def run_conflict(options: dict) -> dict:
    """Run one Chapter 7 scenario using the original experiment function."""
    n = int(options["audience"])
    pairs = int(options["pairs"])
    if pairs not in (8, 16, 64) or n not in (1, 4, 16, 64):
        raise ValueError("Unsupported experiment size")
    if options["mode"] == "learned":
        if n < 2:
            raise ValueError("The learning audience needs at least two bystanders")

        def make_audience():
            """Return a fresh audience for a new pair."""
            return conflict.learning_audience(options["cost"], options["drama"], n)
    else:
        wrong = options["wrong"]
        pc, pa = options["clarify"], options["attack"]
        effective_clarify = (1 - wrong) * pc + wrong * pa
        effective_attack = (1 - wrong) * pa + wrong * pc

        def make_audience():
            """Return a fixed audience with the effective probabilities."""
            return conflict.fixed_audience(
                effective_clarify, effective_attack, n, options["together"]
            )

    original_pairs = conflict.PAIRS
    conflict.PAIRS = pairs
    try:
        return conflict.experiment(
            make_audience,
            care=(options["claimant"], options["respondent"]),
            gamma=options["discount"],
            b=options["outside"],
        )
    finally:
        conflict.PAIRS = original_pairs


def run_accounts(options: dict) -> dict:
    """Run one Chapter 8 scenario with a reproducible random seed."""
    people = int(options["people"])
    events = int(options["events"])
    style = options["style"]
    if style not in ("放假", "只赞公开", "在哪儿说都陪", "先问再赞"):
        raise ValueError("Unknown support rule")
    if people not in (400, 1000, 4000) or events not in (50, 100, 200):
        raise ValueError("Unsupported experiment size")
    accounts.random.seed(7)
    true_curve, false_curve = accounts.live_200_events(style, people, events)
    return {"true": true_curve, "false": false_curve}


def account_examples() -> dict:
    """Return the credit allocation, immediate relief, and one-like examples."""
    public_only, private_too = [0.0] * 3, [0.0] * 3
    for _ in range(400):
        accounts.update(public_only, 4, 1)
    for i in range(4000):
        accounts.update(private_too, 2 if i % 2 == 0 else 4, 1)
    one_like = [0.0] * 3
    accounts.update(one_like, 4, 1)
    return {
        "split": [public_only, private_too],
        "posts": [accounts.posts_today(0), accounts.posts_today(1)],
        "oneLike": [accounts.chance_public([0.0] * 3), accounts.chance_public(one_like)],
    }


def run_json(options_json: str) -> str:
    """Run the requested experiment and return its JSON result."""
    options = json.loads(options_json)
    if options["experiment"] == "conflict":
        return json.dumps(run_conflict(options))
    if options["experiment"] == "accounts":
        return json.dumps(run_accounts(options))
    raise ValueError("Unknown experiment")
