"""
Shared loader for the GloVe word vectors used in lessons 7 and 15.

The 100-dimensional GloVe vectors (Stanford, Wikipedia 2014 + Gigaword 5, 400K words,
public domain under the PDDL), downloaded once from the gensim-data release on GitHub.
Needs numpy. The download is about 130 MB.
"""

import gzip
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np

URL = (
    "https://github.com/RaRe-Technologies/gensim-data/releases/download/"
    "glove-wiki-gigaword-100/glove-wiki-gigaword-100.gz"
)


@dataclass
class Glove:
    words: list[str]
    vectors: np.ndarray  # raw vectors, one row per word
    unit: np.ndarray  # the same rows scaled to length 1, so a dot product is cosine similarity
    index: dict[str, int]

    def similarity(self, a: str, b: str) -> float:
        return float(self.unit[self.index[a]] @ self.unit[self.index[b]])

    def closest(self, target: np.ndarray, exclude: tuple[str, ...] = (), count: int = 5):
        """The words closest to a target vector, with their similarities, best first."""
        scores = self.unit @ (target / np.linalg.norm(target))
        best = (i for i in np.argsort(-scores) if self.words[i] not in exclude)
        return [(self.words[i], float(scores[i])) for _, i in zip(range(count), best)]

    def analogy(self, a: str, b: str, c: str, count: int = 5):
        """b - a + c: "a is to b as c is to ...?" (king - man + woman = queen)."""
        target = self.unit[self.index[b]] - self.unit[self.index[a]] + self.unit[self.index[c]]
        return self.closest(target, exclude=(a, b, c), count=count)


def load_glove(folder: str) -> Glove:
    path = Path(folder) / "glove-wiki-gigaword-100.gz"
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        urllib.request.urlretrieve(URL, path)

    words, rows = [], []
    with gzip.open(path, "rt", encoding="utf8") as f:
        next(f)  # header: "400000 100"
        for line in f:
            parts = line.rstrip().split(" ")
            words.append(parts[0])
            rows.append(np.array(parts[1:], dtype=np.float32))
    vectors = np.vstack(rows)
    unit = vectors / np.linalg.norm(vectors, axis=1, keepdims=True)
    return Glove(words, vectors, unit, {word: i for i, word in enumerate(words)})
