"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import {
  type CSSProperties,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PromptJourney } from "@/features/learn";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/reduced-motion";
import { cn } from "@/lib/utils";
import {
  journeySummary,
  nextStage,
  type Stage,
  stageCaption,
  STAGES,
  type StageState,
  stageState,
} from "../machine";
import { isMotionPaused, setMotionPaused, subscribeToMotionPaused } from "../motion-pause";

export type StageLessons = Partial<
  Record<Stage["id"], { href: string; number: number; title: string }>
>;

/** Position among siblings, for the staggered entrances in globals.css. */
const at = (index: number) => ({ "--i": index }) as CSSProperties;

function RowLabel({ state, children }: { state: StageState; children: React.ReactNode }) {
  return (
    <span data-state={state} className="tpb-dim font-display text-caption text-text-muted">
      {children}
    </span>
  );
}

/**
 * The hero's moving picture: one real GPT-2 run, from prompt to next word, played stage by
 * stage on a loop. A visitor can pause it or step to any stage, and each stage links to the
 * lesson that explains it. It prerenders finished, and stays that way with reduced motion.
 */
export function PromptMachine({
  journey,
  lessons,
  className,
  style,
}: {
  journey: PromptJourney;
  lessons: StageLessons;
  className?: string;
  style?: CSSProperties;
}) {
  const titleId = useId();
  const figureRef = useRef<HTMLElement>(null);
  const reduced = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true);
  const paused = useSyncExternalStore(subscribeToMotionPaused, isMotionPaused, () => false);
  const [stage, setStage] = useState(0);
  const [picked, setPicked] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  const playing = !reduced && !paused;
  // Nothing has played yet with reduced motion: rest on the finished picture until a stage is picked.
  const shown = reduced && !picked ? null : stage;
  const current = STAGES[shown ?? STAGES.length - 1] ?? STAGES[0];
  const lesson = current ? lessons[current.id] : undefined;
  const winner = journey.next[0];

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure || typeof IntersectionObserver === "undefined") return;
    const views = new IntersectionObserver(([entry]) =>
      setOnScreen(Boolean(entry?.isIntersecting)),
    );
    views.observe(figure);
    return () => views.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !onScreen) return;
    const timer = window.setTimeout(() => setStage(nextStage), STAGES[stage]?.ms ?? 3000);
    return () => window.clearTimeout(timer);
  }, [playing, onScreen, stage]);

  const state = (index: number) => stageState(index, shown);

  return (
    <figure
      ref={figureRef}
      aria-labelledby={titleId}
      className={cn(
        "shadow-pop m-0 flex w-full min-w-0 flex-col rounded-lg border border-border bg-surface",
        className,
      )}
      style={style}
    >
      <figcaption className="flex min-h-11 items-center justify-between gap-3 border-b border-border py-1 pr-1 pl-4 sm:pl-6">
        <span id={titleId} className="font-display text-label text-text-muted">
          A real run of <span translate="no">{journey.model.name}</span>
        </span>
        {!reduced && (
          <button
            type="button"
            onClick={() => setMotionPaused(!paused)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-transparent bg-transparent px-3 font-display text-label text-text hover:bg-surface-raised"
          >
            {paused ? (
              <Play aria-hidden className="size-4" />
            ) : (
              <Pause aria-hidden className="size-4" />
            )}
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </figcaption>

      <p className="sr-only">{journeySummary(journey)}</p>

      {/* The picture. Everything in it is also said by the summary above and the captions below. */}
      <div aria-hidden="true" className="grid gap-4 p-4 sm:gap-5 sm:p-6">
        <div className="grid gap-2">
          <RowLabel state={state(0)}>Prompt</RowLabel>
          <p className="m-0 min-h-[52px] rounded-md border border-border bg-surface-raised px-3 py-3 font-mono text-code break-words">
            {[...journey.prompt].map((character, index) => (
              <span
                key={index}
                data-state={state(0)}
                className="tpb-step tpb-step-char"
                style={at(index)}
              >
                {character}
              </span>
            ))}
            <span data-state={state(0)} className="tpb-cursor" />
            {winner && (
              <span
                data-state={state(4)}
                className="tpb-step tpb-step-pop ml-[1ch] inline-block rounded-sm bg-amber-subtle px-1 text-accent-text [--d:2.2s]"
              >
                {winner.text}
              </span>
            )}
          </p>
        </div>

        <div className="grid gap-2">
          <RowLabel state={state(1)}>Tokens and their numbers</RowLabel>
          <ul className="m-0 flex list-none flex-wrap gap-x-1 gap-y-2 p-0">
            {journey.tokens.map((token, index) => (
              <li
                key={index}
                data-state={state(1)}
                className="tpb-step tpb-step-pop grid justify-items-center gap-1"
                style={at(index)}
              >
                <span
                  className={cn(
                    "rounded-sm border px-1.5 py-1 font-mono text-code-small whitespace-pre",
                    index % 2 === 0
                      ? "border-amber bg-amber-subtle"
                      : "border-border-strong bg-surface-raised",
                  )}
                >
                  {token.text}
                </span>
                <span
                  data-state={state(2)}
                  className="tpb-step tpb-step-fade font-mono text-caption text-text-muted tabular-nums"
                  style={at(index)}
                >
                  {token.id}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-2">
          <RowLabel state={state(3)}>The model, {journey.model.layers} layers</RowLabel>
          <div className="flex gap-1">
            {Array.from({ length: journey.model.layers }, (_, index) => (
              <span
                key={index}
                data-state={state(3)}
                className="tpb-layer h-6 min-w-0 flex-1 rounded-sm border"
                style={at(index)}
              />
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <RowLabel state={state(4)}>Chances for the next token</RowLabel>
          <ul className="m-0 grid list-none gap-1 p-0">
            {journey.next.map((candidate, index) => (
              <li
                key={candidate.text}
                className="grid grid-cols-[92px_1fr_48px] items-center gap-2 font-mono text-code-small sm:grid-cols-[112px_1fr_52px]"
              >
                <span
                  data-state={state(4)}
                  className={cn(
                    "tpb-step tpb-step-fade truncate",
                    index === 0 && "text-accent-text",
                  )}
                  style={at(index)}
                >
                  {candidate.text}
                </span>
                <span className="h-3 overflow-hidden rounded-pill bg-surface-raised">
                  <span
                    data-state={state(4)}
                    className={cn(
                      "tpb-step tpb-step-bar block h-full rounded-pill",
                      index === 0 ? "bg-amber" : "bg-border-strong",
                    )}
                    style={{ ...at(index), width: `${candidate.percent}%` }}
                  />
                </span>
                <span
                  data-state={state(4)}
                  className="tpb-step tpb-step-fade text-right tabular-nums [--d:0.5s]"
                  style={at(index)}
                >
                  {candidate.percent.toFixed(1)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-3 border-t border-border p-4 sm:px-6">
        <ol className="m-0 flex list-none flex-wrap gap-1 p-0">
          {STAGES.map((item, index) => {
            const active = (shown ?? STAGES.length - 1) === index;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    setStage(index);
                    setPicked(true);
                    setMotionPaused(true);
                  }}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border px-3 font-display text-label",
                    "transition-[background-color,border-color,color] duration-200 ease-tpb",
                    active
                      ? "border-amber bg-amber-subtle text-text"
                      : "border-border bg-transparent text-text-muted hover:border-border-strong hover:text-text",
                  )}
                >
                  <span aria-hidden="true" className="tabular-nums">
                    {index + 1}
                  </span>
                  {item.label}
                </button>
              </li>
            );
          })}
        </ol>
        <div
          aria-live={playing ? "off" : "polite"}
          className="grid min-h-[110px] content-start gap-1 sm:min-h-[88px]"
        >
          <p className="m-0 text-small text-text">
            {current ? stageCaption(current.id, journey) : null}
          </p>
          {lesson && (
            <Link
              href={lesson.href}
              className="group inline-flex min-h-11 items-center gap-1 justify-self-start font-display text-label text-accent-text no-underline hover:underline"
            >
              Lesson {lesson.number}: {lesson.title}
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform duration-200 ease-tpb group-hover:translate-x-[3px]"
              />
            </Link>
          )}
        </div>
      </div>
    </figure>
  );
}
