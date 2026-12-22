import "server-only";
import { buildTextMap, type Point, type TextMap } from "@/lib/text-map";
import { getLesson, getLessonQuestions, getPublishedLessons, getTracks } from "./content";

/*
 * The map of lessons on the home page: every lesson out in this build, placed by the words it
 * uses (see src/lib/text-map.ts). Worked out at build time from the lessons themselves, so a
 * newly published lesson appears on it, and can be searched, without anyone drawing it.
 */

export interface MapLesson {
  title: string;
  number: number;
  href: string;
  /** Which track it belongs to, as a position in `tracks`. */
  track: number;
  point: Point;
}

export interface LessonMap {
  tracks: { title: string; href: string }[];
  lessons: MapLesson[];
  /** Words several lessons share, floating among the lessons that use them. */
  words: TextMap["words"];
  /** Pairs of lessons with the most words in common, as positions in `lessons`. */
  links: TextMap["links"];
}

let cached: { map: LessonMap; index: TextMap["index"] } | null = null;

function build(): { map: LessonMap; index: TextMap["index"] } {
  const published = getPublishedLessons();
  const questions = getLessonQuestions();
  const tracks = getTracks().filter((track) => track.lessons.some((lesson) => lesson.published));
  const { points, words, links, index } = buildTextMap(
    published.map((lesson) => ({
      title: lesson.title,
      summary: lesson.summary,
      questions: questions[`${lesson.trackSlug}/${lesson.slug}`] ?? [],
      body: getLesson(lesson.trackSlug, lesson.slug)?.body ?? "",
    })),
  );
  return {
    index,
    map: {
      tracks: tracks.map(({ title, href }) => ({ title, href })),
      lessons: published.map((lesson, position) => ({
        title: lesson.title,
        number: lesson.number,
        href: lesson.href,
        track: tracks.findIndex((track) => track.slug === lesson.trackSlug),
        point: points[position]!,
      })),
      words,
      links,
    },
  };
}

function loaded() {
  if (process.env.NODE_ENV === "development") return build();
  return (cached ??= build());
}

export const getLessonMap = (): LessonMap => loaded().map;

/** What the browser needs to match a question to lessons (positions in the map's `lessons`). */
export const getLessonSearchIndex = (): TextMap["index"] => loaded().index;
