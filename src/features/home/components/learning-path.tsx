import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InView } from "@/components/ui/in-view";
import { ModuleGlyph, type Track } from "@/features/learn";
import { stagger } from "@/lib/motion";

/**
 * What the track teaches, as a path through its modules: a rail that draws itself as the
 * section scrolls in, and for each module a small diagram, its lessons and a link to them.
 */
export function LearningPath({ track, className }: { track: Track; className?: string }) {
  const minutes = track.lessons.reduce((sum, lesson) => sum + (lesson.readingMinutes ?? 0), 0);

  return (
    <section aria-labelledby="path-title" className={className}>
      <InView className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="path-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
            What you&apos;ll learn
          </h2>
          <p className="tpb-rise m-0 text-text-muted" style={stagger(1)}>
            {track.title}: {track.lessons.length} lessons in {track.modules.length} modules
            {minutes > 0 && `, about ${minutes} minutes of reading`}.
          </p>
        </div>
        <Link
          href={track.href}
          className={buttonVariants({ variant: "ghost" }, "tpb-rise group text-text")}
          style={stagger(2)}
        >
          See every lesson
          <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
        </Link>
      </InView>

      <InView>
        <ol className="m-0 grid list-none gap-6 p-0 lg:grid-cols-4">
          {track.modules.map((module, index) => (
            <li
              key={module.id}
              className="tpb-path-stop tpb-rise-card grid min-w-0"
              style={{ "--i": index } as CSSProperties}
            >
              <span aria-hidden="true" className="tpb-path-rail" />
              <span aria-hidden="true" className="tpb-path-node" />
              <Card as="div" interactive className="content-start gap-3">
                <ModuleGlyph track={track.slug} id={module.id} className="mb-1 block" />
                <h3 className="m-0 font-display text-title">
                  <Link
                    href={`${track.href}#module-${module.id.toLowerCase()}`}
                    className="text-text no-underline after:absolute after:inset-0 after:rounded-lg hover:text-text"
                  >
                    {module.title}
                  </Link>
                </h3>
                <ul className="m-0 grid list-none gap-1 p-0 text-small text-text-muted">
                  {module.lessons.map((lesson) => (
                    <li key={lesson.slug}>{lesson.title}</li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
      </InView>
    </section>
  );
}
