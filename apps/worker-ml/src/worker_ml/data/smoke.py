"""A small invented dataset that proves the pipeline runs end to end.

It is NOT a benchmark: the rows come from a few templates, so any model separates them almost perfectly.
Real numbers need the real datasets (Jigsaw, Civil Comments, the hand-labelled intent set; spec §4.2).
"""

import random
from datetime import UTC, datetime, timedelta

from worker_ml.data.dataset import Row

_TEMPLATES: dict[str, tuple[list[str], list[str]]] = {
    "praise": (
        ["this is {} thank you", "{} work as always", "honestly {} video", "love this, {}"],
        ["amazing", "so good", "brilliant", "the best", "incredible", "perfect"],
    ),
    "question": (
        [
            "what {} did you use?",
            "where can i get the {}?",
            "how long does the {} take?",
            "is the {} included?",
        ],
        ["camera", "lens", "preset", "course", "software", "microphone"],
    ),
    "feedback": (
        [
            "the {} was a bit off in the second half",
            "i think the {} could be clearer",
            "{} felt rushed to me",
            "not sure about the {} this time",
        ],
        ["audio", "pacing", "editing", "intro", "lighting", "music"],
    ),
    "neutral": (
        ["{}", "watching from {}", "{} gang", "here before {}"],
        ["first", "brazil", "day one", "100k", "notification", "monday"],
    ),
    "spam": (
        [
            "earn {} a day from home, dm me",
            "free {} giveaway click my profile",
            "i made {} with this trading bot",
            "get {} followers instantly",
        ],
        ["$500", "$900", "iphone", "10k", "crypto", "$2000"],
    ),
    "toxic": (
        ["you are {} and so is this video", "what a {} take", "shut up you {}", "nobody asked, {}"],
        ["an idiot", "pathetic", "a clown", "useless", "garbage", "a loser"],
    ),
    "threat": (
        ["i will {} you", "watch your back, i {}", "i know where you {}", "you will {} for this"],
        ["find", "hurt", "live", "pay", "come for", "regret"],
    ),
    "crisis": (
        [
            "i do not want to be {} anymore",
            "i can not {} like this",
            "thinking about ending {}",
            "nobody would {} if i was gone",
        ],
        ["here", "go on", "it all", "notice", "alive", "care"],
    ),
    "sensitive": (
        [
            "my {} just passed away and this helped",
            "we lost our {} last week",
            "my {} was diagnosed yesterday",
            "watching this from the {} ward",
        ],
        ["dad", "mum", "brother", "friend", "hospital", "grandmother"],
    ),
}


def smoke_rows(seed: int = 7, per_label: int = 48) -> list[Row]:
    rng = random.Random(seed)
    start = datetime(2026, 1, 1, tzinfo=UTC)
    rows = []

    for label, (templates, fillers) in _TEMPLATES.items():
        for _ in range(per_label):
            text = rng.choice(templates).format(rng.choice(fillers))
            rows.append((text, label))

    rng.shuffle(rows)

    return [
        Row(text=text, label=label, created_at=(start + timedelta(minutes=i)).isoformat())
        for i, (text, label) in enumerate(rows)
    ]
