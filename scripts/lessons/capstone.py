"""
Rebuilds the real GPT-2 numbers in lesson 16 (Capstone: the journey of one prompt).

It follows one prompt through GPT-2 (see gpt2_runtime.py): its tokens and IDs, the five
most likely next tokens with their raw scores (logits) and their chances at three
temperatures, and the reply GPT-2 writes when it always takes the top token, with the
chance each pick had and the chance it gave to its end-of-text token at every step.

    python3 scripts/lessons/capstone.py /tmp/tx

Run from the repository root after npm install. Needs numpy, onnx and onnxruntime.
"""

import json
import sys
from pathlib import Path

import numpy as np
from gpt2_runtime import GPT2, ROOT, decode, encode, load_model

OUT = ROOT / "src/features/learn/diagrams/capstone.json"

PROMPT = "Mumbai is the capital of the state of"
TEMPERATURES = [0.5, 1, 1.5]  # the same three as lesson 4's table
TOP = 5
STEPS = 12
END_OF_TEXT = 50256  # GPT-2's <|endoftext|> token


def main(folder: str) -> None:
    model = GPT2(load_model(Path(folder)))
    prompt = encode([PROMPT])[0]
    ids = prompt["ids"]

    logits = model.next_logits(ids)
    chances = {t: model.next_chances(ids, temperature=t) for t in TEMPERATURES}
    top = [int(i) for i in np.argsort(-logits)[:TOP]]
    choices = [
        {
            "id": i,
            "text": text,
            "logit": round(float(logits[i]), 4),
            "percent": {str(t): round(float(chances[t][i]) * 100, 1) for t in TEMPERATURES},
        }
        for text, i in zip(decode(top), top)
    ]
    rest = {str(t): round(100 - float(chances[t][top].sum()) * 100, 1) for t in TEMPERATURES}

    reply, context = [], list(ids)
    for _ in range(STEPS):
        step = model.next_chances(context)
        pick = int(np.argmax(step))
        reply.append({
            "id": pick,
            "percent": round(float(step[pick]) * 100, 1),
            "endOfText": float(f"{float(step[END_OF_TEXT]) * 100:.2g}"),
        })
        context.append(pick)
    for token, text in zip(reply, decode([token["id"] for token in reply])):
        token["text"] = text

    for choice in choices:
        print(f"{choice['text']!r:16} logit {choice['logit']:8.4f}  {choice['percent']}")
    print("everything else:", rest)
    print("reply:", "".join(t["text"] for t in reply))
    for t in reply:
        print(f"  {t['text']!r:14} {t['percent']:5.1f}%   end-of-text {t['endOfText']}%")

    OUT.write_text(json.dumps({
        "prompt": PROMPT,
        "tokens": [{"id": i, "text": text} for i, text in zip(ids, prompt["pieces"])],
        "temperatures": TEMPERATURES,
        "next": choices,
        "restPercent": rest,  # the other 50,252 tokens, at each temperature
        "reply": reply,
    }, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/tx")
