import { ContinueLearning, PROMPT_JOURNEY, type Track, type UpcomingTrack } from "@/features/learn";
import type { NewsItem } from "@/features/news";
import { Testimonials, type TestimonialList } from "@/features/testimonials";
import { founderNode, JsonLd, jsonLdGraph, organizationNode, websiteNode } from "@/features/seo";
import { STAGES } from "../machine";
import { ClosingCall } from "./closing-call";
import { ComingNext } from "./coming-next";
import { Hero } from "./hero";
import { LatestNews } from "./latest-news";
import { LearningPath } from "./learning-path";
import type { StageLessons } from "./prompt-machine";

const section = "mx-auto max-w-page px-4 sm:px-6";

/** The published lesson behind each stage of the prompt machine, for its "read more" links. */
function stageLessons(track: Track | null): StageLessons {
  const lessons: StageLessons = {};
  for (const stage of STAGES) {
    const lesson = track?.lessons.find((item) => item.slug === stage.lesson && item.published);
    if (lesson)
      lessons[stage.id] = { href: lesson.href, number: lesson.number, title: lesson.title };
  }
  return lessons;
}

/**
 * The home page: the promise beside a real model run played back, where to start (or carry
 * on), what the track teaches, what learners say, the latest AI news, the tracks coming next,
 * and a last way in.
 */
export function HomePage({
  track,
  news,
  upcoming,
  testimonials,
}: {
  /** The track to start with: the first one. */
  track: Track | null;
  news: NewsItem[];
  upcoming: UpcomingTrack[];
  testimonials: TestimonialList;
}) {
  const first = track?.lessons.find((lesson) => lesson.published);
  const start = first
    ? { href: first.href, label: `Start lesson ${first.number}`, minutes: first.readingMinutes }
    : { href: track?.href ?? "/learn", label: "See the lessons", minutes: null };

  return (
    <>
      {/* Who publishes the site: the home page is where search engines look for it. */}
      <JsonLd data={jsonLdGraph(organizationNode(), founderNode(), websiteNode())} />
      <Hero start={start} journey={PROMPT_JOURNEY} lessons={stageLessons(track)} />
      {track && <ContinueLearning track={track} className={`${section} py-12`} />}
      {track && <LearningPath track={track} className={`${section} pb-12`} />}
      <Testimonials testimonials={testimonials} className={`${section} pb-12`} />
      <LatestNews items={news} className={`${section} pb-12`} />
      <ComingNext tracks={upcoming} after={track?.title ?? "our first track"} className={section} />
      {track && <ClosingCall track={track} start={start} />}
    </>
  );
}
