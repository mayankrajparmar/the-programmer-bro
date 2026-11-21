/*
 * How far along a track is, from which of its planned lessons are published: "planned" (none
 * yet, so the page shows the lesson path), "in-progress" (some) or "complete" (all). Pages
 * word themselves from this, so a path never promises a date and a finished track never
 * promises more.
 */

export type TrackStatus = "planned" | "in-progress" | "complete";

export function trackStatus(lessons: readonly { published: boolean }[]): TrackStatus {
  const published = lessons.filter((lesson) => lesson.published).length;
  if (published === 0) return "planned";
  return published === lessons.length ? "complete" : "in-progress";
}

/** The line under a track's title, e.g. "16 lessons in 4 modules". */
export function trackCountLine(
  lessons: readonly { published: boolean }[],
  moduleCount: number,
): string {
  const total = lessons.length;
  const published = lessons.filter((lesson) => lesson.published).length;
  switch (trackStatus(lessons)) {
    case "planned":
      return `${total} lessons planned in ${moduleCount} modules`;
    case "in-progress":
      return `${published} of ${total} lessons out, in ${moduleCount} modules`;
    case "complete":
      return `${total} lessons in ${moduleCount} modules`;
  }
}
