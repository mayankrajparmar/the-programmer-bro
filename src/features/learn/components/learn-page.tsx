import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InView } from "@/components/ui/in-view";
import { LevelMeter } from "@/components/ui/level-meter";
import { Spotlight } from "@/components/ui/spotlight";
import { Tag } from "@/components/ui/tag";
import { stagger } from "@/lib/motion";
import type { UpcomingTrack } from "../schema";
import type { Track } from "../server/content";
import { trackCountLine, trackStatus } from "../status";
import { ComingNext } from "./coming-next";
import { ModuleGlyph } from "./module-glyph";
import { moduleViews } from "./track-page";
import { TowersScene } from "./track-scenes";

/**
 * /learn: every track that's out, each with its modules laid out beside it, then the tracks
 * being written next.
 */
export function LearnPage({ tracks, upcoming }: { tracks: Track[]; upcoming: UpcomingTrack[] }) {
  return (
    <>
      <PageHero
        title="Learn"
        lead="Short lessons in plain English, each with a quiz at the end. Start at the beginning, or jump to the lesson you need."
        scene={
          <TowersScene
            tracks={tracks.map((track) => ({
              title: track.title,
              href: track.href,
              modules: moduleViews(track),
            }))}
          />
        }
      />

      <div className="mx-auto max-w-page px-4 pt-10 sm:px-6 sm:pt-12">
        <Spotlight>
          <ul className="m-0 grid list-none gap-6 p-0">
            {tracks.map((track) => {
              return (
                <InView as="li" key={track.slug} className="tpb-rise-card grid min-w-0">
                  <Card
                    as="div"
                    spot
                    className="gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center"
                  >
                    <div className="flex min-w-0 flex-col items-start gap-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <LevelMeter level={track.level} />
                        <Tag tone="level">{track.level}</Tag>
                        {trackStatus(track.lessons) === "planned" && <Tag>Coming soon</Tag>}
                      </div>
                      <h2 className="m-0 font-display text-h2">{track.title}</h2>
                      <p className="m-0">{track.description}</p>
                      <p className="m-0 text-small text-text-muted">
                        {trackCountLine(track.lessons, track.modules.length)}.
                      </p>
                      <Link
                        href={track.href}
                        className={buttonVariants(
                          {
                            variant:
                              trackStatus(track.lessons) === "planned" ? "secondary" : "primary",
                          },
                          "group px-5",
                        )}
                      >
                        {trackStatus(track.lessons) === "planned"
                          ? "See the lesson path"
                          : "Open the track"}
                        <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
                      </Link>
                    </div>

                    <InView>
                      <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
                        {track.modules.map((module, index) => (
                          <li
                            key={module.id}
                            className="tpb-rise-card grid min-w-0"
                            style={stagger(index + 2)}
                          >
                            <Link
                              href={`${track.href}#module-${module.id.toLowerCase()}`}
                              className="tpb-lift flex min-h-[88px] items-center gap-4 rounded-md border border-border bg-surface-raised p-3 text-text no-underline transition-[border-color,translate] duration-200 ease-tpb [--lift:2px] hover:border-border-strong hover:text-text"
                            >
                              <ModuleGlyph
                                track={track.slug}
                                id={module.id}
                                className="h-12 w-[72px] flex-none"
                              />
                              <span className="grid min-w-0 gap-0.5">
                                <span className="font-display text-label">{module.title}</span>
                                <span className="text-small text-text-muted">
                                  Module {module.id}, {module.lessons.length}{" "}
                                  {module.lessons.length === 1 ? "lesson" : "lessons"}
                                </span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ol>
                    </InView>
                  </Card>
                </InView>
              );
            })}
          </ul>
        </Spotlight>

        <ComingNext
          tracks={upcoming}
          after={tracks.at(-1)?.title ?? "our first track"}
          className="pt-12"
        />
      </div>
    </>
  );
}
