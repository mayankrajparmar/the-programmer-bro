import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { InView } from "@/components/ui/in-view";
import { LevelMeter } from "@/components/ui/level-meter";
import { stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { UpcomingTrack } from "../schema";

/**
 * The tracks being written after the current ones, as stops along a path that draws itself
 * as it scrolls in: what each teaches and how hard it is. The first is the one up next.
 */
export function ComingNext({
  tracks,
  after,
  className,
}: {
  tracks: UpcomingTrack[];
  /** The title of the newest track that's out. */
  after: string;
  className?: string;
}) {
  if (tracks.length === 0) return null;
  return (
    <InView as="section" aria-labelledby="next-title" className={className}>
      <h2 id="next-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
        Coming next
      </h2>
      <p className="tpb-rise m-0 mb-8 text-text-muted" style={stagger(1)}>
        The tracks we&apos;re writing after {after}.
      </p>
      <ol className="m-0 grid list-none gap-6 p-0 lg:auto-cols-fr lg:grid-flow-col">
        {tracks.map((track, index) => (
          <li
            key={track.title}
            className="tpb-path-stop tpb-rise-card grid min-w-0 content-start gap-2"
            style={stagger(index)}
          >
            <span aria-hidden="true" className="tpb-path-rail" />
            <span
              aria-hidden="true"
              className={cn("tpb-path-node", index > 0 && "tpb-path-node-open")}
            />
            <h3 className="m-0 font-display text-title">
              {track.href ? (
                <Link href={track.href} className="text-text no-underline hover:underline">
                  {track.title}
                </Link>
              ) : (
                track.title
              )}
            </h3>
            {track.summary && <p className="m-0 text-small text-text-muted">{track.summary}</p>}
            <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-text-muted">
              <LevelMeter level={track.level} />
              {track.level}
              {index === 0 && (
                <span className="font-display text-label text-accent-text">Up next</span>
              )}
            </p>
            {track.href && (
              <span className="inline-flex items-center gap-1 font-display text-label text-accent-text">
                See the lesson path
                <ArrowRight aria-hidden className="size-4" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </InView>
  );
}
