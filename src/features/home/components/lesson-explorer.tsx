"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { LessonMap as LessonMapData } from "@/features/learn";
import { delay } from "@/lib/motion";
import { searchTextMap, type TextMap, type TextMatch } from "@/lib/text-map";
import { cn } from "@/lib/utils";
import { type Asked, LessonMap } from "./lesson-map";
import { PauseButton } from "@/components/ui/pause-button";

const SETTLE = 180; // ms after the last key before the question is looked up

let indexRequest: Promise<TextMap["index"]> | null = null;

/** The word index, fetched once, when someone is about to ask something. */
function loadIndex(): Promise<TextMap["index"]> {
  indexRequest ??= fetch("/lesson-search.json").then((response) => {
    if (!response.ok) throw new Error(`lesson-search.json: ${response.status}`);
    return response.json() as Promise<TextMap["index"]>;
  });
  indexRequest.catch(() => {
    indexRequest = null; // the next key tries again
  });
  return indexRequest;
}

/** The dot that stands for a track's lessons: filled for the first, a ring for the second. */
function TrackDot({ track }: { track: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-3 flex-none rounded-pill border-[3px] border-amber",
        track % 2 === 0 && "bg-amber",
      )}
    />
  );
}

/**
 * The hero's two halves, tied together: a question box that finds the lessons answering it,
 * and the map they sit on. The matching runs in the browser, so what's typed goes nowhere.
 */
export function LessonExplorer({
  map,
  suggestions,
  intro,
  actions,
}: {
  map: LessonMapData;
  /** Ready-made questions with their answers, so a tap works before anything is fetched. */
  suggestions: Asked[];
  intro: ReactNode;
  actions: ReactNode;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<Asked | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const question = text.trim();
    if (question.length < 3) return;
    const ready = suggestions.find((item) => item.question === question);
    let current = true;
    const timer = window.setTimeout(
      () => {
        if (ready) return setAsked(ready);
        loadIndex().then(
          (index) => {
            if (!current) return;
            setFailed(false);
            setAsked({ question, matches: searchTextMap(index, question) });
          },
          () => current && setFailed(true),
        );
      },
      ready ? 0 : SETTLE,
    );
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text, suggestions]);

  const change = (value: string) => {
    setText(value);
    if (value.trim().length < 3) {
      setAsked(null);
      setFailed(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const best = asked?.matches[0];
    if (best) router.push(map.lessons[best.text]!.href);
  };

  return (
    <div className="grid items-center gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex min-w-0 flex-col items-start gap-6">
        {intro}

        <div className="tpb-in grid w-full max-w-[520px] gap-3" style={delay(0.7)}>
          <form onSubmit={submit} role="search" className="grid gap-2">
            <label htmlFor={inputId} className="font-display text-label">
              Ask a question, find the lesson
            </label>
            <span className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text-muted"
              />
              <input
                ref={input}
                id={inputId}
                type="text"
                autoComplete="off"
                enterKeyHint="go"
                maxLength={120}
                value={text}
                onFocus={() => void loadIndex().catch(() => {})}
                onChange={(event) => change(event.target.value)}
                placeholder="What is a token?"
                className="min-h-14 w-full rounded-lg border border-border-strong bg-surface py-3 pr-14 pl-12 font-body text-body text-text placeholder:text-text-muted hover:border-text-muted"
              />
              {text && (
                <button
                  type="button"
                  aria-label="Clear the question"
                  onClick={() => {
                    change("");
                    input.current?.focus();
                  }}
                  className="absolute top-1/2 right-1.5 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-text-muted hover:text-text"
                >
                  <X aria-hidden className="size-5" />
                </button>
              )}
            </span>
          </form>

          {/* As tall as three answers, so nothing below moves when they come and go. */}
          <div aria-live="polite" className="min-h-[196px] sm:min-h-[172px]">
            {asked && !failed ? (
              <Answers map={map} matches={asked.matches} />
            ) : failed ? (
              <p className="m-0 text-small text-text-muted">
                The lesson search didn&apos;t load. Check your connection and type again, or{" "}
                <Link href="/learn">see every lesson</Link>.
              </p>
            ) : (
              <ul aria-label="Questions to try" className="m-0 flex list-none flex-wrap gap-2 p-0">
                {suggestions.map(({ question }) => (
                  <li key={question}>
                    <button
                      type="button"
                      onClick={() => change(question)}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-pill border border-border bg-bg px-4 text-left font-body text-small text-text transition-colors duration-200 ease-tpb hover:border-amber hover:bg-amber-subtle"
                    >
                      {question}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {actions}
      </div>

      <figure className="tpb-in m-0 grid min-w-0" style={delay(0.3)}>
        <div className="relative h-[380px] sm:h-[460px] lg:h-[600px]">
          <LessonMap map={map} asked={asked} />
          <div className="absolute top-0 right-0">
            <PauseButton />
          </div>
        </div>
        <figcaption className="grid gap-1 text-small text-text-muted">
          <span className="flex flex-wrap gap-x-5">
            {map.tracks.map((track, index) => (
              <Link
                key={track.href}
                href={track.href}
                className="inline-flex min-h-11 items-center gap-2 font-display text-label text-text no-underline hover:text-text hover:underline"
              >
                <TrackDot track={index} />
                {track.title}
              </Link>
            ))}
          </span>
          Every dot is a lesson, placed by the words it uses, and lines join the lessons with the
          most in common. Drag to turn it, or press a dot to open that lesson.
        </figcaption>
      </figure>
    </div>
  );
}

/** The lessons a question matches, best first. */
function Answers({ map, matches }: { map: LessonMapData; matches: TextMatch[] }) {
  const best = matches[0]?.score ?? 1;
  if (matches.length === 0) {
    return (
      <p className="m-0 text-small text-text-muted">
        No lesson covers that yet. Try other words, or <Link href="/learn">see every lesson</Link>.
      </p>
    );
  }
  return (
    <ol aria-label="Lessons that answer it" className="m-0 grid list-none gap-1 p-0">
      {matches.map(({ text, score }, rank) => {
        const lesson = map.lessons[text]!;
        return (
          <li key={lesson.href} className="tpb-in" style={delay(rank * 0.06)}>
            <Link
              href={lesson.href}
              className={cn(
                "group grid min-h-14 grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md border px-4 py-1.5 text-text no-underline hover:border-amber hover:text-text",
                rank === 0 ? "border-amber bg-amber-subtle" : "border-border bg-surface",
              )}
            >
              <TrackDot track={lesson.track} />
              <span className="grid min-w-0">
                <span className="truncate font-display text-label">{lesson.title}</span>
                <span className="text-caption text-text-muted">
                  {map.tracks[lesson.track]?.title}, lesson {lesson.number}
                </span>
              </span>
              <span className="flex items-center gap-3">
                {/* How close each one is, against the best. The order says the same. */}
                <span
                  aria-hidden="true"
                  className="h-1.5 w-12 overflow-hidden rounded-pill bg-border max-sm:hidden"
                >
                  <span
                    className="block h-full rounded-pill bg-amber"
                    style={{ width: `${(score / best) * 100}%` }}
                  />
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-4 text-accent-text transition-transform duration-200 ease-tpb group-hover:translate-x-[3px]"
                />
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
