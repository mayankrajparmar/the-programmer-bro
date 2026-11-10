import type { CSSProperties } from "react";

/*
 * A small moving diagram for each module of How AI Works, drawn from what the module teaches:
 * A, AI and the fields nested inside it; B, chances for the next word; C, a neural network;
 * D, an agent's loop. Decorative: the module's title and lessons sit right beside it.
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

const GLYPHS: Record<string, () => React.ReactNode> = {
  A: Rings,
  B: Bars,
  C: Network,
  D: Loop,
};

/** The diagram for a module, by its letter; nothing for a module without one. */
export function ModuleGlyph({ id, className }: { id: string; className?: string }) {
  const Glyph = GLYPHS[id];
  if (!Glyph) return null;
  return (
    <svg viewBox="0 0 96 64" width={96} height={64} aria-hidden="true" className={className}>
      <Glyph />
    </svg>
  );
}
