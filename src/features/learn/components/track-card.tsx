"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LevelMeter } from "@/components/ui/level-meter";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/utils";
import { summarizeProgress } from "../progress/summary";
import { useProgress } from "../progress/use-progress";
import { ModuleGlyph } from "./module-glyph";

interface CardLesson {
  key: string;
  number: number;
  title: string;
  href: string;
  published: boolean;
}

export interface TrackCardView {
  slug: string;
  title: string;
  description: string;
  level: string;
  href: string;
  /** e.g. "5 of 13 lessons out, in 3 modules". */
  countLine: string;
  modules: { id: string; title: string; lessons: CardLesson[] }[];
}

/** "4 lessons", or "4 lessons, 1 out" while a module is being written. */
function moduleLine(lessons: readonly CardLesson[]): string {
  const out = lessons.filter((lesson) => lesson.published).length;
  const total = `${lessons.length} ${lessons.length === 1 ? "lesson" : "lessons"}`;
  if (out === lessons.length) return total;
  return out === 0 ? `${total}, coming soon` : `${total}, ${out} out`;
}

/**
 * One track on the home page: what it teaches, module by module, with a cell for each lesson
 * that fills in once it's done, and a button to the next lesson. Prerenders as a first visit;
 * saved progress appears right after hydration.
 */
export function TrackCard({ track }: { track: TrackCardView }) {
  const progress = useProgress();
  const lessons = track.modules.flatMap((module) => module.lessons);
  const { done, doneCount, upNext } = summarizeProgress(progress, lessons);
  const next = lessons.find((lesson) => lesson.key === upNext);
  const started = doneCount > 0;
  const action = next
    ? {
        href: next.href,
        label: started
          ? `Continue with lesson ${next.number}: ${next.title}`
          : `Start lesson ${next.number}: ${next.title}`,
      }
    : { href: track.href, label: "Review the track" };

  return (
    <Card as="div" spot className="grid-rows-[auto_auto_1fr_auto] gap-6 sm:p-8">
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <LevelMeter level={track.level} />
          <Tag tone="level">{track.level}</Tag>
        </div>
        <h3 className="m-0 font-display text-h2">
          <Link href={track.href} className="text-text no-underline hover:underline">
            {track.title}
          </Link>
        </h3>
        <p className="m-0">{track.description}</p>
      </div>

      <div className="grid gap-2">
        <ProgressBar
          label={`${track.title} progress`}
          value={doneCount}
          max={lessons.length}
          valueText={`${doneCount} of ${lessons.length} lessons done`}
        />
        <p className="m-0 flex flex-wrap justify-between gap-x-4 text-small text-text-muted">
          <span>{track.countLine}</span>
          <span>{doneCount} done</span>
        </p>
      </div>

      <ul className="m-0 grid list-none content-start gap-0 p-0">
        {track.modules.map((module) => (
          <li key={module.id} className="border-t border-border">
            <Link
              href={`${track.href}#module-${module.id.toLowerCase()}`}
              className="group grid min-h-[84px] grid-cols-[72px_1fr_auto] items-center gap-4 py-2 text-text no-underline hover:text-text"
            >
              <ModuleGlyph track={track.slug} id={module.id} className="h-auto w-[72px]" />
              <span className="grid gap-1.5">
                <span className="font-display text-title group-hover:text-accent-text">
                  {module.title}
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span aria-hidden="true" className="flex gap-1">
                    {module.lessons.map((lesson) => (
                      <span
                        key={lesson.key}
                        className={cn(
                          "h-3 w-5 rounded-[3px] border",
                          done.has(lesson.key)
                            ? "border-amber bg-amber"
                            : lesson.published
                              ? "border-amber bg-amber-subtle"
                              : "border-dashed border-border-strong",
                        )}
                      />
                    ))}
                  </span>
                  <span className="text-small text-text-muted">{moduleLine(module.lessons)}</span>
                </span>
              </span>
              <ArrowRight
                aria-hidden
                className="size-4 text-text-muted transition-transform duration-200 ease-tpb group-hover:translate-x-[3px] group-hover:text-accent-text"
              />
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href={action.href}
        className={buttonVariants(
          { variant: next ? "primary" : "secondary" },
          "group justify-between px-5 py-2.5 text-left",
        )}
      >
        {action.label}
        <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
      </Link>
    </Card>
  );
}
