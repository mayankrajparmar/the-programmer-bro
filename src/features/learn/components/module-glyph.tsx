import type { CSSProperties } from "react";

/*
 * A small moving diagram for each module, drawn from what the module teaches. How AI Works:
 * A, AI and the fields nested inside it; B, chances for the next word; C, a neural network;
 * D, an agent's loop. Prompt Engineering: A, a prompt being typed; B, a prompt's parts in
 * order (instructions, material, question); C, steps chained into a result. Decorative: the
 * module's title and lessons sit right beside it.
 */

const at = (index: number) => ({ "--i": index }) as CSSProperties;
const part = "tpb-glyph-part";
const line = "tpb-glyph-part tpb-glyph-line fill-none stroke-amber";

function Rings() {
  return (
    <>
      {[30, 22, 14].map((radius, index) => (
        <circle
          key={radius}
          cx={48}
          cy={32}
          r={radius}
          className={`${part} fill-none stroke-border-strong`}
          strokeWidth={1.5}
          style={at(index)}
        />
      ))}
      <circle cx={48} cy={32} r={6} className={`${part} fill-amber`} style={at(3)} />
    </>
  );
}

function Bars() {
  return (
    <>
      {[72, 30, 22, 12].map((width, index) => (
        <rect
          key={width}
          x={12}
          y={8 + index * 13}
          width={width}
          height={8}
          rx={4}
          className={`${part} ${index === 0 ? "fill-amber" : "fill-border-strong"}`}
          style={at(index)}
        />
      ))}
    </>
  );
}

const LAYERS: [number, number[]][] = [
  [14, [14, 32, 50]],
  [48, [8, 24, 40, 56]],
  [82, [22, 42]],
];

function Network() {
  const edges = LAYERS.slice(0, -1).flatMap(([x, ys], layer) => {
    const [nextX, nextYs] = LAYERS[layer + 1] ?? [x, []];
    return ys.flatMap((y) => nextYs.map((nextY) => ({ x, y, nextX, nextY, layer })));
  });
  return (
    <>
      {edges.map((edge) => (
        <path
          key={`${edge.x}-${edge.y}-${edge.nextY}`}
          d={`M${edge.x} ${edge.y}L${edge.nextX} ${edge.nextY}`}
          pathLength={1}
          className="tpb-glyph-part fill-none stroke-border-strong"
          strokeWidth={1}
          style={at(edge.layer * 2 + 1)}
        />
      ))}
      {LAYERS.flatMap(([x, ys], layer) =>
        ys.map((y) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={4.5}
            className={`${part} ${layer === LAYERS.length - 1 ? "fill-amber" : "fill-text-muted"}`}
            style={at(layer * 2)}
          />
        )),
      )}
    </>
  );
}

/** Three points of a loop: think, act, look at the result. */
const LOOP: [number, number][] = [
  [48, 8],
  [70, 46],
  [26, 46],
];

function Loop() {
  return (
    <>
      {LOOP.map(([x, y], index) => {
        const [nextX, nextY] = LOOP[(index + 1) % LOOP.length] ?? [x, y];
        return (
          <path
            key={`arc-${x}`}
            d={`M${x} ${y}A26 26 0 0 1 ${nextX} ${nextY}`}
            pathLength={1}
            className={line}
            strokeWidth={1.5}
            strokeLinecap="round"
            style={at(index * 2 + 1)}
          />
        );
      })}
      {LOOP.map(([x, y], index) => (
        <circle
          key={`node-${x}`}
          cx={x}
          cy={y}
          r={6}
          className={`${part} ${index === 0 ? "fill-amber" : "fill-text-muted"}`}
          style={at(index * 2)}
        />
      ))}
    </>
  );
}

/** A prompt box: two typed lines and the cursor. */
function PromptBox() {
  return (
    <>
      <rect
        x={6}
        y={10}
        width={84}
        height={44}
        rx={8}
        className={`${part} fill-none stroke-border-strong`}
        strokeWidth={1.5}
        style={at(0)}
      />
      <rect
        x={16}
        y={22}
        width={52}
        height={6}
        rx={3}
        className={`${part} fill-text-muted`}
        style={at(1)}
      />
      <rect
        x={16}
        y={36}
        width={34}
        height={6}
        rx={3}
        className={`${part} fill-text-muted`}
        style={at(2)}
      />
      <rect
        x={54}
        y={34}
        width={3}
        height={10}
        rx={1.5}
        className={`${part} fill-amber`}
        style={at(3)}
      />
    </>
  );
}

/** A prompt's parts in order: instructions, the material, then the question. */
function Parts() {
  return (
    <>
      {[
        { y: 8, width: 60, fill: "fill-text-muted" },
        { y: 22, width: 80, fill: "fill-border-strong" },
        { y: 36, width: 80, fill: "fill-border-strong" },
        { y: 50, width: 44, fill: "fill-amber" },
      ].map((bar, index) => (
        <rect
          key={bar.y}
          x={8}
          y={bar.y}
          width={bar.width}
          height={8}
          rx={4}
          className={`${part} ${bar.fill}`}
          style={at(index)}
        />
      ))}
    </>
  );
}

/** Steps chained into a result. */
function Chain() {
  const xs = [14, 48, 82];
  return (
    <>
      {xs.slice(0, -1).map((x, index) => (
        <path
          key={`link-${x}`}
          d={`M${x + 8} 32H${(xs[index + 1] ?? x) - 8}`}
          pathLength={1}
          className={line}
          strokeWidth={1.5}
          strokeLinecap="round"
          style={at(index * 2 + 1)}
        />
      ))}
      {xs.map((x, index) => (
        <rect
          key={`step-${x}`}
          x={x - 8}
          y={24}
          width={16}
          height={16}
          rx={4}
          className={`${part} ${index === xs.length - 1 ? "fill-amber" : "fill-text-muted"}`}
          style={at(index * 2)}
        />
      ))}
    </>
  );
}

const GLYPHS: Record<string, () => React.ReactNode> = {
  "how-ai-works/A": Rings,
  "how-ai-works/B": Bars,
  "how-ai-works/C": Network,
  "how-ai-works/D": Loop,
  "prompt-engineering/A": PromptBox,
  "prompt-engineering/B": Parts,
  "prompt-engineering/C": Chain,
};

/** The diagram for a track's module, by its letter; nothing for a module without one. */
export function ModuleGlyph({
  track,
  id,
  className,
}: {
  track: string;
  id: string;
  className?: string;
}) {
  const Glyph = GLYPHS[`${track}/${id}`];
  if (!Glyph) return null;
  return (
    <svg viewBox="0 0 96 64" width={96} height={64} aria-hidden="true" className={className}>
      <Glyph />
    </svg>
  );
}
