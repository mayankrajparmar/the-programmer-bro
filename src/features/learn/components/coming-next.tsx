import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { InView } from "@/components/ui/in-view";
import { LevelMeter } from "@/components/ui/level-meter";
import { Spotlight } from "@/components/ui/spotlight";
import { Tag } from "@/components/ui/tag";
import type { UpcomingTrack } from "../schema";
import { stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The tracks being written after the current one, in the order they're planned: a card
 * each, with how hard it is on a meter that lights up as the section scrolls in. The first
 * is marked as the one being written now.
 */
export function ComingNext({
  tracks,
  after,
  className,
}: {
  tracks: UpcomingTrack[];
  /** The title of the track that's out now. */
  after: string;
  className?: string;
}) {
  if (tracks.length === 0) return null;
  return (
    <InView as="section" aria-labelledby="next-title" className={className}>
      <div>
        <h2 id="next-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
          Coming next
        </h2>
        <p className="tpb-rise m-0 mb-6 text-text-muted" style={stagger(1)}>
          The tracks we&apos;re writing after {after}.
        </p>
      </div>
      <div>
        <Spotlight>
          <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track, index) => (
              <li
                key={track.title}
                className="tpb-rise-card grid min-w-0"
                style={stagger(index + 2)}
              >
                <Card
                  as="div"
                  spot
                  interactive={Boolean(track.href)}
                  className={cn("content-start gap-3", index === 0 && "border-amber")}
                >
                  <div className="flex min-h-6 items-center justify-between gap-3">
                    <LevelMeter level={track.level} />
                    <span
                      className={cn(
                        "font-display text-label",
                        index === 0 ? "text-accent-text" : "text-text-muted",
                      )}
                    >
                      {index === 0 ? "Up next" : "Coming soon"}
                    </span>
                  </div>
                  <h3 className="m-0 font-display text-title">
                    {track.href ? (
                      <Link
                        href={track.href}
                        className="text-text no-underline after:absolute after:inset-0 after:rounded-lg hover:text-text"
                      >
                        {track.title}
                      </Link>
                    ) : (
                      track.title
                    )}
                  </h3>
                  {track.summary && <p className="m-0 text-text-muted">{track.summary}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Tag tone="level">{track.level}</Tag>
                    {track.href && (
                      <span className="inline-flex items-center gap-1 font-display text-label text-accent-text">
                        See the lesson path
                        <ArrowRight aria-hidden className="size-4" />
                      </span>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </Spotlight>
      </div>
    </InView>
  );
}
