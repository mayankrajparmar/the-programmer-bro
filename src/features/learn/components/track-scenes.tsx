"use client";

import { useMemo } from "react";
import { Scene, type SceneLesson } from "@/features/scenes";
import type { Progress } from "../progress/progress-store";
import { summarizeProgress } from "../progress/summary";
import { useProgress } from "../progress/use-progress";
import type { TrackModuleView } from "./track-overview";

const HEIGHT = "h-[300px] sm:h-[380px] lg:h-[430px]";

/** A track's lessons as a scene shows them, with this browser's progress. */
function sceneModules(
  progress: Progress,
  modules: readonly TrackModuleView[],
  trackHref: string,
): SceneLesson[][] {
  const { done, upNext } = summarizeProgress(
    progress,
    modules.flatMap((module) => module.lessons),
  );
  return modules.map((module) =>
    module.lessons.map((lesson) => ({
      key: lesson.key,
      label: `${lesson.number}. ${lesson.title}`,
      note: done.has(lesson.key)
        ? "Done"
        : lesson.key === upNext
          ? "Up next"
          : lesson.published
            ? module.title
            : "Coming soon",
      href: lesson.published ? lesson.href : `${trackHref}#module-${module.id.toLowerCase()}`,
      state: done.has(lesson.key)
        ? "done"
        : lesson.key === upNext
          ? "next"
          : lesson.published
            ? "out"
            : "planned",
    })),
  );
}

export interface SceneTrack {
  title: string;
  href: string;
  modules: TrackModuleView[];
}

/** /learn: every track as a tower, a slab for each lesson. */
export function TowersScene({ tracks }: { tracks: SceneTrack[] }) {
  const progress = useProgress();
  const data = useMemo(
    () => ({
      tracks: tracks.map(({ title, href, modules }) => ({
        title,
        modules: sceneModules(progress, modules, href),
      })),
    }),
    [progress, tracks],
  );
  return (
    <Scene
      name="towers"
      data={data}
      className={HEIGHT}
      caption="A slab for every lesson. It turns amber when you finish it."
    />
  );
}

/** A track page: the track as a neural network, a neuron for each lesson. */
export function NetworkScene({ track }: { track: SceneTrack }) {
  const progress = useProgress();
  const data = useMemo(
    () => ({ layers: sceneModules(progress, track.modules, track.href) }),
    [progress, track],
  );
  return (
    <Scene
      name="network"
      data={data}
      className={HEIGHT}
      caption="A layer for each module and a neuron for each lesson. Finish one and it stays lit."
    />
  );
}
