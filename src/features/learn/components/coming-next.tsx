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
                  <h3 className="m-0 font-display text-title">{track.title}</h3>
                  {track.summary && <p className="m-0 text-text-muted">{track.summary}</p>}
                  <Tag tone="level" className="justify-self-start">
                    {track.level}
                  </Tag>
                </Card>
              </li>
            ))}
          </ul>
        </Spotlight>
      </div>
    </InView>
  );
}
