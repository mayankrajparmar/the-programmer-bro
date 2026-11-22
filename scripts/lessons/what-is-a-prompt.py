"""
Shows how the words in a prompt change what a model predicts, for Prompt Engineering
lesson 1 (What is a prompt, really?). GPT-2 reads two prompts with the same ending, one
with no context and one with a little, and we record its chances for the next word.

    git clone --depth 1 https://github.com/poloclub/transformer-explainer /tmp/tx
    python3 scripts/lessons/what-is-a-prompt.py /tmp/tx

For each prompt it saves GPT-2's six most likely next tokens and five draws of the next
token, picked at random but weighted by those chances (temperature 1), with the random
seeds 1 to 5 so every run of this script gives the same draws. Writes
src/features/learn/diagrams/what-is-a-prompt.json. Running GPT-2 is in gpt2_runtime.py.
"""

import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gpt2_runtime import GPT2, ROOT, decode, encode, load_model  # noqa: E402

OUT = ROOT / "src/features/learn/diagrams/what-is-a-prompt.json"

PROMPTS = {
    "bare": "I had a cup of",
    "context": "Every morning at the chai stall near the station, I had a cup of",
}
TOP = 6
SEEDS = [1, 2, 3, 4, 5]


def main(folder: str) -> None:
    gpt2 = GPT2(load_model(Path(folder)))
    results = {}
    for name, prompt in PROMPTS.items():
        ids = encode([prompt])[0]["ids"]
        chances = gpt2.next_chances(ids)
        draws = [int(np.random.default_rng(seed).choice(len(chances), p=chances)) for seed in SEEDS]
        results[name] = {
            "prompt": prompt,
            "tokens": len(ids),
            "top": gpt2.top_next(ids, TOP),
            "draws": decode(draws),
        }
        print(f"{name}: {prompt!r} ({len(ids)} tokens)")
        print("  most likely next:", [(t["text"], t["percent"]) for t in results[name]["top"]])
        print("  five draws:", results[name]["draws"])
    OUT.write_text(json.dumps({"seeds": SEEDS, "prompts": results}, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/tx")
