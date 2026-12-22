import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { LessonMap } from "@/features/learn";
import { delay } from "@/lib/motion";
import { LessonExplorer } from "./lesson-explorer";
import type { Asked } from "./lesson-map";
import { LiveDotField } from "./live-dot-field";

const HEADLINE: { word: string; mark?: boolean }[] = [
  { word: "Learn" },
  { word: "how" },
  { word: "AI" },
  { word: "really", mark: true },
  { word: "works" },
];

/**
 * The home page's opening: the promise, a question box, and every lesson from every track on
 * one turning map that answers it, over a dot field that lights up under the pointer.
 */
export function Hero({
  start,
  map,
  suggestions,
}: {
  start: { href: string; label: string };
  map: LessonMap;
  suggestions: Asked[];
}) {
  return (
    <div className="tpb-parallax relative overflow-hidden border-b border-border">
      <div className="tpb-parallax-back">
        <LiveDotField />
      </div>
      <section
        aria-labelledby="hero-title"
        className="tpb-parallax-front relative mx-auto max-w-page px-4 py-10 sm:px-6 lg:py-8"
      >
        <LessonExplorer
          map={map}
          suggestions={suggestions}
          intro={
            <>
              {/* The display style drops to 36px below 640px wide (design-system note). */}
              <h1
                id="hero-title"
                className="m-0 max-w-[560px] font-display text-display max-sm:text-[36px]/[40px]"
              >
                {HEADLINE.map(({ word, mark }, index) => (
                  <span key={word}>
                    {index > 0 && " "}
                    <span
                      className={mark ? "tpb-word tpb-mark" : "tpb-word"}
                      style={delay(0.1 + index * 0.08)}
                    >
                      {word}
                    </span>
                  </span>
                ))}
              </h1>
              <p className="tpb-in m-0 max-w-[520px]" style={delay(0.55)}>
                Free, bite-sized lessons on how models work and how to write prompts that get
                results, with a quiz after every lesson.
              </p>
            </>
          }
          actions={
            <div className="tpb-in flex w-full flex-wrap gap-3" style={delay(0.85)}>
              <Link
                href={start.href}
                className={buttonVariants({ variant: "primary" }, "group px-5 max-sm:w-full")}
              >
                {start.label}
                <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
              </Link>
              <Link
                href="/news"
                className={buttonVariants({ variant: "secondary" }, "bg-bg px-5 max-sm:w-full")}
              >
                Read today&apos;s AI news
              </Link>
            </div>
          }
        />
      </section>
    </div>
  );
}
