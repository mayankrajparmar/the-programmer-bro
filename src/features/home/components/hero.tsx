import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { PromptJourney } from "@/features/learn";
import { delay } from "@/lib/motion";
import { LiveDotField } from "./live-dot-field";
import { PromptMachine, type StageLessons } from "./prompt-machine";

const HEADLINE: { word: string; mark?: boolean }[] = [
  { word: "Learn" },
  { word: "how" },
  { word: "AI" },
  { word: "really", mark: true },
  { word: "works" },
];

/**
 * The home page's opening: the promise, two ways in, and the prompt machine, a real model run
 * played back over a dot field that lights up under the pointer.
 */
export function Hero({
  start,
  journey,
  lessons,
}: {
  start: { href: string; label: string };
  journey: PromptJourney;
  lessons: StageLessons;
}) {
  return (
    <div className="tpb-parallax relative overflow-hidden border-b border-border">
      <div className="tpb-parallax-back">
        <LiveDotField />
      </div>
      <section
        aria-labelledby="hero-title"
        className="tpb-parallax-front relative mx-auto flex max-w-page flex-wrap items-center gap-x-12 gap-y-8 px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="flex min-w-0 flex-[1_1_400px] flex-col items-start gap-6">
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
            Free, bite-sized lessons from the basics to expert level, a quiz after every lesson, and
            the day&apos;s AI news in plain English.
          </p>
          <div className="tpb-in flex w-full flex-wrap gap-3" style={delay(0.7)}>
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
        </div>

        <PromptMachine
          journey={journey}
          lessons={lessons}
          className="tpb-in flex-[1_1_520px] lg:max-w-[620px]"
          style={delay(0.3)}
        />
      </section>
    </div>
  );
}
