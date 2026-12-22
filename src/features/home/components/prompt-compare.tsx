"use client";

import { type CSSProperties, useId, useState } from "react";
import { cn } from "@/lib/utils";
import type { ReplyPiece } from "../reply";

export interface ComparedPrompt {
  id: string;
  label: string;
  prompt: string;
  reply: ReplyPiece[][][];
  /** What the reply shows, in one line, worked out from the saved text. */
  verdict: string;
}

/**
 * One request asked two ways, and a real reply to each. Picking a prompt streams its reply in
 * word by word, the way a model writes, with the blanks it left marked. It plays only when it
 * scrolls in or a prompt is picked; with reduced motion the words are simply there.
 */
export function PromptCompare({
  model,
  ranOn,
  options,
  className,
}: {
  model: string;
  ranOn: string;
  options: ComparedPrompt[];
  className?: string;
}) {
  const titleId = useId();
  const [picked, setPicked] = useState(0);
  const [round, setRound] = useState(0); // remounts the reply, so it streams again

  return (
    <figure
      aria-labelledby={titleId}
      className={cn(
        "shadow-pop m-0 flex w-full min-w-0 flex-col rounded-lg border border-border bg-surface",
        className,
      )}
    >
      <figcaption className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 border-b border-border px-4 py-2 sm:px-6">
        <span id={titleId} className="font-display text-label text-text-muted">
          Real replies from <span translate="no">{model}</span>
        </span>
        <span className="text-caption text-text-muted">{ranOn}</span>
      </figcaption>

      <div className="grid gap-4 p-4 sm:p-6">
        <div role="group" aria-label="Prompt to send" className="flex flex-wrap gap-2">
          {options.map((option, index) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={index === picked}
              onClick={() => {
                setPicked(index);
                setRound((count) => count + 1);
              }}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center rounded-pill border px-4 font-display text-label",
                "transition-[background-color,border-color,color] duration-200 ease-tpb",
                index === picked
                  ? "border-amber bg-amber-subtle text-text"
                  : "border-border-strong bg-transparent text-text-muted hover:text-text",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Both stay in the layout, one on top of the other, so the figure never changes height. */}
        <div className="grid">
          {options.map((option, index) => {
            const on = index === picked;
            let word = 0;
            return (
              <div
                key={on ? `${option.id}-${round}` : option.id}
                data-on={on}
                className={cn(
                  "col-start-1 row-start-1 grid content-start gap-4",
                  !on && "invisible",
                )}
              >
                <p className="m-0 justify-self-end rounded-lg rounded-br-sm border border-amber bg-amber-subtle px-4 py-3 text-small text-text sm:max-w-[85%]">
                  <span className="sr-only">Prompt: </span>
                  {option.prompt}
                </p>
                <div className="tpb-stream grid gap-3 rounded-lg rounded-bl-sm border border-border bg-surface-raised px-4 py-3 text-small">
                  <span className="sr-only">Reply: </span>
                  {option.reply.map((lines, paragraph) => (
                    <p key={paragraph} className="m-0">
                      {lines.map((pieces, row) => (
                        <span key={row} className="block">
                          {pieces.map((piece, position) => (
                            <span
                              key={position}
                              className={cn(
                                "tpb-stream-word",
                                piece.blank &&
                                  "rounded-[4px] bg-amber-subtle box-decoration-clone text-accent-text",
                              )}
                              style={{ "--i": word++ } as CSSProperties}
                            >
                              {piece.text}
                            </span>
                          ))}
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p
        aria-live="polite"
        className="m-0 border-t border-border px-4 py-3 text-small text-text sm:px-6 sm:py-4"
      >
        {options[picked]?.verdict}
      </p>
    </figure>
  );
}
