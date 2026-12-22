/*
 * Turns a set of texts into numbers, so they can be placed on a map and searched by meaning
 * without a server or a model: each text becomes a list of word weights (TF-IDF: a word
 * counts for more the more a text uses it and the fewer other texts do), and two texts are
 * close when their lists point the same way (cosine similarity).
 *
 * `buildTextMap` runs at build time; `searchTextMap` runs in the browser on its result.
 * Everything here is deterministic, so a build always draws the same map.
 */

export type Point = readonly [x: number, y: number, z: number];

export interface TextMapInput {
  /** What the text is called. Its words count for much more than the body's. */
  title: string;
  summary: string;
  /** Everyday questions the text answers, so it's found by words it doesn't use itself. */
  questions: readonly string[];
  body: string;
}

export interface TextMap {
  /** Where each text sits, in the order given, inside a ball of radius 1. */
  points: Point[];
  /** Words several texts share, each placed among the texts that use it. */
  words: { text: string; point: Point }[];
  /** Pairs of texts that are each other's near neighbours by meaning. */
  links: [number, number][];
  /** For each word stem: how rare it is, then the texts it matters in and by how much. */
  index: Record<string, { rarity: number; in: [text: number, weight: number][] }>;
}

export interface TextMatch {
  text: number;
  /** Cosine similarity between the question and the text, 0 to 1. */
  score: number;
}

/** Words too common to say what a text is about. */
const STOP_WORDS = new Set(
  `a about above after again all also always am an and another any anyone anything are around as
  ask at away back be because been before being below between both but by call came can cannot
  come could day did do does doing done down each either else end enough even ever every everything
  few find first for from full gave get getting give given go goes going got had has have
  having he her here hers him his how however i if in instead into is it its itself just keep know
  last less let lets like little long look lot made make makes making many may me mean means might
  more most much must my need needs never new next no none not nothing now of off often on once one
  only or other others our out over own part put rather really right said same say says see seen
  set several she should show shows since so some someone something still such take tell than that
  the their them then there these they thing things this those though three through time to
  together too try turn two under until up us use used uses using very want wants was way we well
  went were what when where whether which while who whole whom whose why will with within without
  won work works would yes yet you your yours yourself im ive dont doesnt didnt isnt arent
  wont cant couldnt wasnt thats whats youll youre youve lesson lessons track quiz ai`.split(/\s+/),
);

/** Cuts common endings, so "tokens", "token" and "tokenised" meet at one stem. */
export function stem(word: string): string {
  let root = word;
  for (const [ending, swap, shortest] of [
    ["isation", "", 4],
    ["ization", "", 4],
    ["ations", "", 5],
    ["ation", "", 5],
    ["ating", "", 5],
    ["ated", "", 5],
    ["ate", "", 5],
    ["ising", "", 5],
    ["izing", "", 5],
    ["ised", "", 5],
    ["ized", "", 5],
    ["ies", "y", 3],
    ["sses", "ss", 2],
    ["ing", "", 4],
    ["ed", "", 4],
    ["es", "e", 4],
    ["ly", "", 5],
    ["er", "", 5],
  ] as const) {
    if (root.endsWith(ending) && root.length - ending.length >= shortest) {
      root = root.slice(0, -ending.length) + swap;
      break;
    }
  }
  if (root.length > 3 && root.endsWith("s") && !/(ss|us|is|as)$/.test(root))
    root = root.slice(0, -1);
  // "running" → "runn" → "run", and a final "e" goes, so "hallucinate" meets "hallucinating".
  if (/([bdgkmnprt])\1$/.test(root) && root.length > 3) root = root.slice(0, -1);
  if (root.length > 4 && root.endsWith("e")) root = root.slice(0, -1);
  return root;
}

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "")
    .match(/[a-z][a-z0-9]+/g) ?? [];

/** Sayings whose words mean nothing one by one, and the word that says the same. */
const SAYINGS: [RegExp, string][] = [
  [/\b(mak(e|es|ing)|made) (things|stuff|facts|answers|it) up\b/gi, "hallucinate"],
];

/** The stems that carry meaning in a text, in order. */
export function meaningfulStems(text: string): string[] {
  const plain = SAYINGS.reduce((all, [saying, word]) => all.replace(saying, word), text);
  return wordsOf(plain)
    .filter((word) => !STOP_WORDS.has(word))
    .map(stem)
    .filter((root) => root.length > 1);
}

/** Lesson Markdown without its code, markup and links, so only the prose counts. */
export function proseOnly(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\]\([^)]*\)/g, "] ")
    .replace(/https?:\S+/g, " ");
}

/** In the map, a title counts as this many mentions of its words, and a summary as this many. */
const TITLE_WEIGHT = 14;
const SUMMARY_WEIGHT = 6;
/** In search, how much of a match comes from what a text is about, against its body. */
const HEADLINE_SHARE = 0.75;
/** Body words kept for each text in the search index: enough to find it, small to send. */
const INDEX_WORDS = 40;
const MAP_WORDS = 48;
/** Below this, a question and a text share next to nothing. */
const WEAKEST_MATCH = 0.06;

/** The strongest directions in a symmetric matrix, by power iteration with deflation. */
function strongestDirections(matrix: number[][], count: number): number[][] {
  const size = matrix.length;
  const rest = matrix.map((row) => [...row]);
  return Array.from({ length: count }, (_, direction) => {
    let vector = Array.from({ length: size }, (_, i) => Math.sin((i + 1) * (direction + 1.7)));
    let value = 0;
    for (let step = 0; step < 300; step++) {
      const next = rest.map((row) => row.reduce((sum, cell, i) => sum + cell * vector[i]!, 0));
      value = Math.hypot(...next);
      if (value < 1e-12) return vector.map(() => 0);
      vector = next.map((cell) => cell / value);
    }
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) rest[i]![j]! -= value * vector[i]! * vector[j]!;
    }
    return vector;
  });
}

/** Nudges points apart until none sit on top of each other, then fits them in the unit ball. */
function spread(points: number[][], gap: number): number[][] {
  const placed = points.map((point) => [...point]);
  for (let step = 0; step < 200; step++) {
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const [a, b] = [placed[i]!, placed[j]!];
        const away = a.map((value, axis) => value - b[axis]!);
        const distance = Math.hypot(...away) || 1e-6;
        if (distance >= gap) continue;
        const push = ((gap - distance) / distance) * 0.25;
        away.forEach((value, axis) => {
          a[axis]! += value * push;
          b[axis]! -= value * push;
        });
      }
    }
  }
  const reach = Math.max(...placed.map((point) => Math.hypot(...point)), 1e-6);
  return placed.map((point) => point.map((value) => value / reach));
}

const round = (value: number, places: number) => Number(value.toFixed(places));
const toPoint = (point: number[]): Point => [
  round(point[0] ?? 0, 3),
  round(point[1] ?? 0, 3),
  round(point[2] ?? 0, 3),
];

export function buildTextMap(texts: readonly TextMapInput[]): TextMap {
  if (texts.length === 0) return { points: [], words: [], links: [], index: {} };

  // Where texts sit comes from what they say: the body, with title and summary counting more.
  const vectors = weigh(
    texts.map(({ title, summary, body }) =>
      countStems([
        [title, TITLE_WEIGHT],
        [summary, SUMMARY_WEIGHT],
        [proseOnly(body), 1],
      ]),
    ),
  ).vectors;

  const similarity = vectors.map((a) =>
    vectors.map((b) => {
      let sum = 0;
      for (const [root, weight] of a) sum += weight * (b.get(root) ?? 0);
      return sum;
    }),
  );

  // Principal components of the texts: the three directions they differ along the most.
  const size = texts.length;
  const rowMean = similarity.map((row) => row.reduce((sum, cell) => sum + cell, 0) / size);
  const allMean = rowMean.reduce((sum, mean) => sum + mean, 0) / size;
  const centred = similarity.map((row, i) =>
    row.map((cell, j) => cell - rowMean[i]! - rowMean[j]! + allMean),
  );
  const axes = strongestDirections(centred, 3);
  const points = spread(
    texts.map((_, i) => axes.map((axis) => axis[i]! * Math.sqrt(size))),
    1.15,
  );

  // Two texts are linked when either is among the other's two nearest.
  const links = new Map<string, [number, number]>();
  similarity.forEach((row, i) => {
    const nearest = row
      .map((score, j) => ({ score, j }))
      .filter(({ j }) => j !== i)
      .sort((a, b) => b.score - a.score || a.j - b.j)
      .slice(0, 2);
    for (const { j } of nearest)
      links.set([i, j].sort((a, b) => a - b).join("-"), [Math.min(i, j), Math.max(i, j)]);
  });

  return {
    points: points.map(toPoint),
    words: mapWords(texts, vectors, points),
    links: [...links.values()],
    index: searchIndex(texts, vectors),
  };
}

/** How often a text uses each stem, over parts that count for more or less. */
function countStems(parts: readonly (readonly [text: string, weight: number])[]) {
  const count = new Map<string, number>();
  for (const [text, weight] of parts) {
    for (const root of meaningfulStems(text)) count.set(root, (count.get(root) ?? 0) + weight);
  }
  return count;
}

/** TF-IDF: each text as weights whose squares sum to 1, so a dot product is a cosine. */
function weigh(counts: Map<string, number>[]) {
  const usedBy = new Map<string, number>();
  for (const count of counts) {
    for (const root of count.keys()) usedBy.set(root, (usedBy.get(root) ?? 0) + 1);
  }
  const rarity = (root: string) => Math.log(1 + counts.length / ((usedBy.get(root) ?? 0) + 0.5));
  const vectors = counts.map((count) => {
    const weights = [...count].map(
      ([root, times]) => [root, (1 + Math.log(times)) * rarity(root)] as const,
    );
    const length = Math.hypot(...weights.map(([, weight]) => weight)) || 1;
    return new Map(weights.map(([root, weight]) => [root, weight / length]));
  });
  return { vectors, rarity };
}

/** What search needs: mostly each text's headline words, and a little of its body. */
function searchIndex(texts: readonly TextMapInput[], bodies: Map<string, number>[]) {
  const headlines = weigh(
    texts.map(({ title, summary, questions }) =>
      countStems([
        [title, 2],
        [summary, 2],
        ...questions.map((question) => [question, 2] as const),
      ]),
    ),
  );
  const index = new Map<string, TextMap["index"][string]>();
  texts.forEach((_, text) => {
    const strongest = new Map(
      [...bodies[text]!]
        .sort(([rootA, a], [rootB, b]) => b - a || rootA.localeCompare(rootB))
        .slice(0, INDEX_WORDS)
        .map(([root, weight]) => [root, weight * (1 - HEADLINE_SHARE)]),
    );
    for (const [root, weight] of headlines.vectors[text]!) {
      strongest.set(root, (strongest.get(root) ?? 0) + weight * HEADLINE_SHARE);
    }
    for (const [root, weight] of strongest) {
      const entry = index.get(root) ?? { rarity: round(headlines.rarity(root), 2), in: [] };
      entry.in.push([text, round(weight, 3)]);
      index.set(root, entry);
    }
  });
  return Object.fromEntries(index);
}

/**
 * The words that say most about several texts, each sitting at the weighted middle of them.
 * Only words from a title or a summary count, since those name subjects.
 */
function mapWords(
  texts: readonly TextMapInput[],
  vectors: Map<string, number>[],
  points: number[][],
): TextMap["words"] {
  // A stem isn't a word: show the form the texts use most.
  const forms = new Map<string, Map<string, number>>();
  for (const { title, summary, body } of texts) {
    for (const word of wordsOf(`${title} ${summary} ${proseOnly(body)}`)) {
      if (STOP_WORDS.has(word) || word.length < 4) continue;
      const uses = forms.get(stem(word)) ?? new Map<string, number>();
      uses.set(word, (uses.get(word) ?? 0) + 1);
      forms.set(stem(word), uses);
    }
  }
  const subjects = new Set(
    texts.flatMap((text) => meaningfulStems(`${text.title} ${text.summary}`)),
  );
  const usedBy = new Map<string, number>();
  for (const vector of vectors) {
    for (const root of vector.keys()) usedBy.set(root, (usedBy.get(root) ?? 0) + 1);
  }
  return [...usedBy]
    .filter(
      ([root, uses]) =>
        uses >= 2 &&
        uses <= Math.max(3, texts.length * 0.6) &&
        subjects.has(root) &&
        forms.has(root),
    )
    .map(([root]) => ({
      root,
      weight: vectors.reduce((sum, vector) => sum + (vector.get(root) ?? 0), 0),
    }))
    .sort((a, b) => b.weight - a.weight || a.root.localeCompare(b.root))
    .slice(0, MAP_WORDS)
    .map(({ root }) => {
      const middle = [0, 0, 0];
      let total = 0;
      vectors.forEach((vector, text) => {
        const weight = (vector.get(root) ?? 0) ** 2;
        total += weight;
        points[text]!.forEach((value, axis) => (middle[axis]! += value * weight));
      });
      const [text] = [...forms.get(root)!].sort(
        ([a, x], [b, y]) => y - x || a.localeCompare(b),
      )[0]!;
      return { text, point: toPoint(middle.map((value) => (value / (total || 1)) * 1.12)) };
    });
}

/**
 * The texts closest to a question, best first. While the last word is still being typed it
 * matches any word that starts the same way. Empty when no word of the question is known.
 */
export function searchTextMap(index: TextMap["index"], question: string, limit = 3): TextMatch[] {
  const stems = [...new Set(meaningfulStems(question))];
  const scores = new Map<number, number>();
  let length = 0;
  for (const [position, root] of stems.entries()) {
    // hasOwn, because a question can hold a word like "constructor" that every object has.
    let entry = Object.hasOwn(index, root) ? index[root] : undefined;
    if (!entry && position === stems.length - 1 && root.length >= 4) {
      const begun = Object.keys(index).find((known) => known.startsWith(root));
      entry = begun ? index[begun] : undefined;
    }
    if (!entry) continue;
    length += entry.rarity ** 2;
    for (const [text, weight] of entry.in) {
      scores.set(text, (scores.get(text) ?? 0) + weight * entry.rarity);
    }
  }
  const ranked = [...scores]
    .map(([text, score]) => ({ text, score: score / (Math.sqrt(length) || 1) }))
    .sort((a, b) => b.score - a.score || a.text - b.text);
  // A stray shared word isn't an answer, and nor is a text far behind the best one.
  const bar = Math.max(WEAKEST_MATCH, (ranked[0]?.score ?? 0) * 0.3);
  return ranked.filter(({ score }) => score >= bar).slice(0, limit);
}
