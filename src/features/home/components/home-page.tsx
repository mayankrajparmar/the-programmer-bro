import {
  ComingNext,
  type LessonMap,
  type Track,
  TrackPicker,
  type UpcomingTrack,
} from "@/features/learn";
import type { NewsItem } from "@/features/news";
import { founderNode, JsonLd, jsonLdGraph, organizationNode, websiteNode } from "@/features/seo";
import { type TestimonialList, Testimonials } from "@/features/testimonials";
import { ClosingCall } from "./closing-call";
import { Exhibits } from "./exhibits";
import { Hero } from "./hero";
import { LatestNews } from "./latest-news";
import type { Asked } from "./lesson-map";

const section = "mx-auto max-w-page px-4 sm:px-6";

/**
 * The home page: every lesson on one map that answers questions, each track with its modules,
 * two real model runs to play with, what learners say, the latest AI news, the tracks coming
 * next, and a last way in to each track.
 */
export function HomePage({
  tracks,
  map,
  suggestions,
  news,
  upcoming,
  testimonials,
}: {
  /** Every track with a lesson out, in order; the first is the one to start with. */
  tracks: Track[];
  map: LessonMap;
  /** Questions to try on the map, with the lessons that answer them. */
  suggestions: Asked[];
  news: NewsItem[];
  upcoming: UpcomingTrack[];
  testimonials: TestimonialList;
}) {
  const first = tracks[0]?.lessons.find((lesson) => lesson.published);
  const start = first
    ? { href: first.href, label: `Start lesson ${first.number}` }
    : { href: "/learn", label: "See the lessons" };

  return (
    <>
      {/* Who publishes the site: the home page is where search engines look for it. */}
      <JsonLd data={jsonLdGraph(organizationNode(), founderNode(), websiteNode())} />
      <Hero start={start} map={map} suggestions={suggestions} />
      <TrackPicker tracks={tracks} className={`${section} pt-16`} />
      <Exhibits className={`${section} pt-20`} />
      <Testimonials testimonials={testimonials} className={`${section} pt-20`} />
      <LatestNews items={news} className={`${section} pt-20`} />
      <ComingNext
        tracks={upcoming}
        after={tracks.at(-1)?.title ?? "our first track"}
        className={`${section} pt-20`}
      />
      <ClosingCall tracks={tracks} />
    </>
  );
}
