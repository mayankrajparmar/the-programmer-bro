import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { InView } from "@/components/ui/in-view";
import type { Track } from "@/features/learn";
import { stagger } from "@/lib/motion";
import { LiveDotField } from "./live-dot-field";

/** The page's last word: how little it takes to begin, and the way in. */
export function ClosingCall({
  track,
  start,
}: {
  track: Track;
  start: { href: string; label: string; minutes: number | null };
}) {
  return (
    // -mb-16 takes up the footer's top margin, so the band runs straight into the footer.
    <div className="tpb-parallax relative mt-12 -mb-16 overflow-hidden border-t border-border">
      <div className="tpb-parallax-back">
        <LiveDotField />
      </div>
      <InView
        as="section"
        aria-labelledby="closing-title"
        className="relative mx-auto flex max-w-page flex-col items-start gap-6 px-4 py-16 sm:px-6"
      >
        <h2
          id="closing-title"
          className="tpb-rise-mask m-0 max-w-[640px] font-display text-h1 max-sm:text-h2"
        >
          {start.minutes
            ? `Your first lesson takes ${start.minutes} minutes`
            : "Start with the first lesson"}
        </h2>
        <p className="tpb-rise m-0 max-w-[520px]" style={stagger(2)}>
          There&apos;s nothing to sign up for. Your progress is saved in this browser, so you can
          stop after any lesson and pick up where you left off.
        </p>
        <div className="tpb-rise flex w-full flex-wrap gap-3" style={stagger(4)}>
          <Link
            href={start.href}
            className={buttonVariants({ variant: "primary" }, "group px-5 max-sm:w-full")}
          >
            {start.label}
            <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
          </Link>
          <Link
            href={track.href}
            className={buttonVariants({ variant: "secondary" }, "bg-bg px-5 max-sm:w-full")}
          >
            See all {track.lessons.length} lessons
          </Link>
        </div>
      </InView>
    </div>
  );
}
