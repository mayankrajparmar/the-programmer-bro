"""
Rebuilds the word-vector bias numbers used in lesson 15 (Using AI responsibly).

Using the same GloVe vectors as lesson 7 (see glove.py), it measures how much closer each
job word sits to male words than to female words: the average cosine similarity to
he/him/his/man/men/boy minus the average to she/her/hers/woman/women/girl. Positive leans
male, negative leans female. It also runs the analogy "man is to doctor as woman is to ...?".

It writes the results, plus the vectors needed to recheck them, for the figure and the
unit tests.

    python3 scripts/lessons/gender-bias.py /tmp/glove

Needs numpy. The first run downloads about 130 MB.
"""

import json
import sys
from pathlib import Path

import numpy as np
from glove import load_glove

OUT = Path(__file__).resolve().parents[2] / "src/features/learn/diagrams/gender-bias.json"

MALE = ["he", "him", "his", "man", "men", "boy"]
FEMALE = ["she", "her", "hers", "woman", "women", "girl"]
JOBS = [
    "homemaker", "receptionist", "hairdresser", "nurse", "teacher",
    "doctor", "programmer", "scientist", "engineer", "manager",
]
ANALOGY = ("man", "doctor", "woman")


def main(folder: str) -> None:
    glove = load_glove(folder)

    def lean(word: str) -> float:
        male = np.mean([glove.similarity(word, m) for m in MALE])
        female = np.mean([glove.similarity(word, f) for f in FEMALE])
        return float(male - female)

    jobs = sorted(({"word": w, "lean": round(lean(w), 4)} for w in JOBS), key=lambda j: j["lean"])
    for job in jobs:
        print(f"{job['word']:13} {job['lean']:+.4f}")

    closest = glove.analogy(*ANALOGY, count=5)
    a, b, c = ANALOGY
    print(f"{b} - {a} + {c} is closest to:", [(w, round(s, 3)) for w, s in closest])

    sample = sorted(set(MALE + FEMALE + JOBS + list(ANALOGY) + [w for w, _ in closest]))
    OUT.write_text(json.dumps({
        "male": MALE,
        "female": FEMALE,
        "jobs": jobs,
        "analogy": {"a": a, "b": b, "c": c,
                    "closest": [{"word": w, "similarity": round(s, 4)} for w, s in closest]},
        "vectors": {w: [round(float(v), 6) for v in glove.vectors[glove.index[w]]] for w in sample},
    }))
    print(f"Wrote {len(jobs)} jobs and {len(sample)} vectors to {OUT}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/glove")
