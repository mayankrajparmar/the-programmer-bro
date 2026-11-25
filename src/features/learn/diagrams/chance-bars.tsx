import { cn } from "@/lib/utils";

/*
 * A model's chances for the next token, as bars on a 0–100% scale, shared by the lessons
 * that show real GPT-2 numbers. One colour; every value is also written as text.
 */

export const percentText = (percent: number) => `${percent.toFixed(1)}%`;

export interface BarRow {
  text: string;
  percent: number;
  /** A summary row ("the other tokens"): plain muted text and a grey bar. */
  muted?: boolean;
}

/** Tokens with their chances, as bars on a 0–100% scale. */
export function ChanceBars({
  label,
  rows,
  compact = false,
}: {
  label: string;
  rows: readonly BarRow[];
  /** A narrow label column, for charts in half-width panels. */
  compact?: boolean;
}) {
  return (
    <ol aria-label={label} className="m-0 grid list-none gap-2 p-0">
      {rows.map((row, index) => (
        <li
          key={`${index}-${row.text}`}
          className={cn(
            "grid items-center gap-2 text-small",
            compact
              ? "grid-cols-[6.5rem_1fr_3.5rem]"
              : "grid-cols-[minmax(0,9rem)_1fr_3.25rem] sm:grid-cols-[11rem_1fr_3.5rem]",
          )}
        >
          {row.muted ? (
            <span className="text-text-muted">{row.text}</span>
          ) : (
            <span className="font-mono text-code-small whitespace-pre">
              {row.text.startsWith(" ") && <span className="text-text-muted">·</span>}
              {row.text.trimStart()}
            </span>
          )}
          <span aria-hidden className="h-3 border-l border-border-strong">
            <span
              className={cn(
                "block h-full min-w-px rounded-r-sm",
                row.muted ? "bg-border-strong" : "bg-amber",
              )}
              style={{ width: `${row.percent}%` }}
            />
          </span>
          <span className="text-right tabular-nums">{percentText(row.percent)}</span>
        </li>
      ))}
    </ol>
  );
}
