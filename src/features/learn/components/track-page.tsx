import { PageHero } from "@/components/layout/page-hero";
import { LevelMeter } from "@/components/ui/level-meter";
import { Tag } from "@/components/ui/tag";
import { JsonLd } from "@/features/seo";
import { trackCountLine } from "../status";
import { lessonKey } from "../progress/progress-store";
import type { Track } from "../server/content";
import { trackJsonLd } from "../server/structured-data";
import { TrackOverview, type TrackModuleView } from "./track-overview";
import { NetworkScene } from "./track-scenes";

/** A track's modules and lessons as its page, and the scenes, show them. */
export const moduleViews = (track: Track): TrackModuleView[] =>
  track.modules.map((module) => ({
    id: module.id,
    title: module.title,
    lessons: module.lessons.map((lesson) => ({
      key: lessonKey(track.slug, lesson.slug),
      number: lesson.number,
      title: lesson.title,
      summary: lesson.summary,
      href: lesson.href,
      published: lesson.published,
      draft: lesson.draft,
      readingMinutes: lesson.readingMinutes,
    })),
  }));

/** A track's page: what it covers, your progress, and its lessons module by module. */
export function TrackPage({ track }: { track: Track }) {
  const modules = moduleViews(track);

  return (
    <>
      <JsonLd data={trackJsonLd(track)} />
      <PageHero
        title={track.title}
        lead={track.description}
        breadcrumbs={[{ label: "Learn", href: "/learn" }, { label: track.title }]}
        scene={<NetworkScene track={{ title: track.title, href: track.href, modules }} />}
      >
        <LevelMeter level={track.level} />
        <Tag tone="level">{track.level}</Tag>
        <span>{trackCountLine(track.lessons, track.modules.length)}</span>
      </PageHero>

      <div className="mx-auto max-w-page px-4 pt-8 sm:px-6 sm:pt-10">
        <TrackOverview trackSlug={track.slug} trackTitle={track.title} modules={modules} />
      </div>
    </>
  );
}
