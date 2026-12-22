import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { InView } from "@/components/ui/in-view";
import type { Track } from "@/features/learn";
import { stagger } from "@/lib/motion";
import { LiveDotField } from "./live-dot-field";

/** The page's last word: how little it takes to begin, and the first lesson of each track. */
export function ClosingCall({ tracks }: { tracks: Track[] }) {
  const ways = tracks.flatMap((track) => {
    const lesson = track.lessons.find((item) => item.published);
    return lesson ? [{ track: track.title, lesson }] : [];
  });
  const minutes = ways[0]?.lesson.readingMinutes;
  if (ways.length === 0) return null;

  return (
    // -mb-16 takes up the footer's top margin, so the band runs straight into the footer.
    <div className="tpb-parallax relative mt-20 -mb-16 overflow-hidden border-t border-border">
      <div className="tpb-parallax-back">
        <LiveDotField />
      </div>
      <InView
        as="section"
        aria-labelledby="closing-title"
        className="relative mx-auto grid max-w-page items-center gap-x-12 gap-y-8 px-4 py-16 sm:px-6 lg:grid-cols-2"
      >
        <div className="grid gap-4">
          <h2
            id="closing-title"
            className="tpb-rise-mask m-0 max-w-[560px] font-display text-h1 max-sm:text-h2"
          >
            {minutes ? `Your first lesson takes ${minutes} minutes` : "Start with the first lesson"}
          </h2>
          <p className="tpb-rise m-0 max-w-[520px]" style={stagger(2)}>
            There&apos;s nothing to sign up for. Your progress is saved in this browser, so you can
            stop after any lesson and pick up where you left off.
          </p>
        </div>
        <ul className="m-0 grid list-none gap-3 p-0">
          {ways.map(({ track, lesson }, index) => (
            <li key={lesson.href} className="tpb-rise-card" style={stagger(index * 2 + 2)}>
              <Link
                href={lesson.href}
                className="tpb-lift group flex items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4 text-text no-underline transition-[border-color,translate] duration-200 ease-tpb hover:border-amber hover:text-text sm:p-6"
              >
                <span className="grid gap-1">
                  <span className="text-small text-text-muted">
                    {track}, lesson {lesson.number}
                    {lesson.readingMinutes && `, ${lesson.readingMinutes} minutes`}
                  </span>
                  <span className="font-display text-title">{lesson.title}</span>
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-5 flex-none text-accent-text transition-transform duration-200 ease-tpb group-hover:translate-x-[3px]"
                />
              </Link>
            </li>
          ))}
        </ul>
      </InView>
    </div>
  );
}
