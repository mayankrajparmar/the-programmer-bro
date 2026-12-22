import { InView } from "@/components/ui/in-view";
import { Spotlight } from "@/components/ui/spotlight";
import { stagger } from "@/lib/motion";
import { lessonKey } from "../progress/progress-store";
import type { Track } from "../server/content";
import { trackCountLine, trackStatus } from "../status";
import { TrackCard } from "./track-card";

/**
 * The home page's way into every track with a lesson out: a card each, side by side, with
 * its modules, how far this browser has got, and a button to the next lesson.
 */
export function TrackPicker({ tracks, className }: { tracks: Track[]; className?: string }) {
  const out = tracks.filter((track) => trackStatus(track.lessons) !== "planned");
  if (out.length === 0) return null;
  return (
    <InView as="section" aria-labelledby="tracks-title" className={className}>
      <h2 id="tracks-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
        Pick a track
      </h2>
      <p className="tpb-rise m-0 mb-8 max-w-[640px] text-text-muted" style={stagger(1)}>
        New to AI? Start with the first one. Already using it every day? Any track works on its own.
      </p>
      <Spotlight>
        <ul className="m-0 grid list-none gap-6 p-0 lg:grid-cols-2">
          {out.map((track, index) => (
            <li
              key={track.slug}
              className="tpb-rise-card grid min-w-0"
              style={stagger(index * 2 + 2)}
            >
              <TrackCard
                track={{
                  slug: track.slug,
                  title: track.title,
                  description: track.description,
                  level: track.level,
                  href: track.href,
                  countLine: trackCountLine(track.lessons, track.modules.length),
                  modules: track.modules.map((module) => ({
                    id: module.id,
                    title: module.title,
                    lessons: module.lessons.map((lesson) => ({
                      key: lessonKey(track.slug, lesson.slug),
                      number: lesson.number,
                      title: lesson.title,
                      href: lesson.href,
                      published: lesson.published,
                    })),
                  })),
                }}
              />
            </li>
          ))}
        </ul>
      </Spotlight>
    </InView>
  );
}
