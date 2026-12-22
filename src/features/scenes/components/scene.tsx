"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PauseButton } from "@/components/ui/pause-button";
import { isMotionPaused, subscribeToMotionPaused } from "@/lib/motion-pause";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/reduced-motion";
import { cn } from "@/lib/utils";
import type { Builder } from "../stage";
import type { SceneData, SceneName, Pick } from "../types";

/** Each scene is its own download, fetched only on a page that shows it. */
const BUILDERS: { [Name in SceneName]: () => Promise<{ build: Builder<SceneData[Name]> }> } = {
  towers: () => import("../scenes/towers"),
  network: () => import("../scenes/network"),
  headlines: () => import("../scenes/headlines"),
  bookshelf: () => import("../scenes/bookshelf"),
  keys: () => import("../scenes/keys"),
  sculpture: () => import("../scenes/sculpture"),
};

type Stage = NonNullable<ReturnType<typeof import("../stage").startStage>>;

/** Runs a task once the page has settled, so a scene never competes with the text. */
function whenIdle(task: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(task, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(task, 200);
  return () => clearTimeout(id);
}

/** Brings a card on this page into view, marks it for a moment, and moves focus to its link. */
function showCard(card: HTMLElement) {
  card.scrollIntoView({ block: "center" });
  const link = card.querySelector<HTMLElement>("a[target]") ?? card.querySelector("a");
  link?.focus({ preventScroll: true });
  delete card.dataset.found;
  void card.offsetWidth; // so pressing the same one again plays the mark again
  card.dataset.found = "true";
}

export interface SceneProps<Name extends SceneName> {
  name: Name;
  data: SceneData[Name];
  /** One line on what the picture shows and how to use it. */
  caption?: React.ReactNode;
  /** The height of the picture, as a class. */
  className?: string;
}

/**
 * A lit 3D picture, built from the page's own content. It loads after the page, only where
 * it can be seen, and never on a browser without WebGL: the text beside it stands alone. It's
 * a picture to a screen reader too: whatever pressing it opens is also a link on the page.
 */
export function Scene<Name extends SceneName>({
  name,
  data,
  caption,
  className,
}: SceneProps<Name>) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [tip, setTip] = useState<{ pick: Pick; x: number; y: number; right: boolean } | null>(null);
  const router = useRouter();
  const reduced = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true);
  const paused = useSyncExternalStore(subscribeToMotionPaused, isMotionPaused, () => false);
  const [theme, setTheme] = useState(0); // goes up when the theme changes, to rebuild in its colours

  useEffect(() => {
    if (!host.current) return;
    const views = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          views.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    views.observe(host.current);
    const themes = new MutationObserver(() => setTheme((count) => count + 1));
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      views.disconnect();
      themes.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near) return;
    let current = true;
    const cancel = whenIdle(() => {
      void Promise.all([import("../stage"), BUILDERS[name](), document.fonts?.ready])
        .then(([{ startStage }, { build }]) => {
          if (!current || !host.current) return;
          stage.current = startStage(host.current, build, data, {
            onPoint: (target, at) =>
              setTip((before) => (target?.pick ? { pick: target.pick, ...at } : before && null)),
            onPick: ({ pick }) => {
              if (!pick) return;
              if (!pick.href.startsWith("#")) return router.push(pick.href);
              const card = document.getElementById(pick.href.slice(1));
              if (card) showCard(card);
              else if (pick.elsewhere) window.open(pick.elsewhere, "_blank", "noopener");
            },
          });
          stage.current?.setPlaying(
            !prefersReducedMotion() && !isMotionPaused(),
            prefersReducedMotion(),
          );
          setReady(stage.current !== null);
        })
        // Offline, or the graphics driver said no: the page is complete without it.
        .catch(() => setReady(false));
    });
    return () => {
      current = false;
      cancel();
      stage.current?.stop();
      stage.current = null;
    };
  }, [near, name, data, theme, router]);

  useEffect(() => {
    stage.current?.setPlaying(!reduced && !paused, reduced);
  }, [reduced, paused]);

  return (
    <figure className="m-0 grid min-w-0" data-scene={name} data-ready={ready}>
      <div
        ref={host}
        className={cn(
          "relative transition-opacity duration-700 ease-tpb",
          ready ? "opacity-100" : "opacity-0",
          className,
        )}
      >
        {tip && (
          <span
            aria-hidden="true"
            className="shadow-pop pointer-events-none absolute z-10 grid max-w-[260px] gap-0.5 rounded-md border border-amber bg-bg px-3 py-2"
            style={{
              left: tip.x,
              top: tip.y,
              // Clear of what it names: above it, or below near the top, and inside the picture.
              transform: `translate(${tip.right ? "-80%" : "-20%"}, ${tip.y < 96 ? "24px" : "calc(-100% - 20px)"})`,
            }}
          >
            <span className="font-display text-label text-text">{tip.pick.label}</span>
            {tip.pick.note && <span className="text-caption text-text-muted">{tip.pick.note}</span>}
          </span>
        )}
      </div>
      {/* Keeps its place while the picture loads, so nothing moves when it arrives. */}
      <figcaption
        className={cn(
          "flex min-h-11 items-center justify-between gap-4 text-small text-text-muted",
          !ready && "invisible",
        )}
      >
        <span>{caption}</span>
        <PauseButton />
      </figcaption>
    </figure>
  );
}
