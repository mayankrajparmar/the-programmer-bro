import { DotField } from "@/components/brand/dot-field";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import { delay } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The band that opens every page after the home page: breadcrumbs, the page's one h1 rising
 * in word by word, a lead paragraph and a line of details, over the dot field that lights up
 * under the pointer. As the page scrolls, the field drifts behind and the text rises away.
 * `scene` is the page's 3D picture (features/scenes), beside the text on wide screens and
 * under it on narrow ones.
 */
export function PageHero({
  title,
  titleId,
  lead,
  breadcrumbs,
  scene,
  children,
}: {
  title: string;
  /** An id for the h1, to label the page's main region with. */
  titleId?: string;
  lead?: React.ReactNode;
  breadcrumbs?: Crumb[];
  scene?: React.ReactNode;
  /** A line of details under the lead: tags, counts, dates. */
  children?: React.ReactNode;
}) {
  const words = title.split(" ");
  const after = 0.1 + words.length * 0.05;

  return (
    <div className="tpb-parallax relative overflow-hidden border-b border-border">
      <div className="tpb-parallax-back">
        <DotField signals={false} />
      </div>
      <header
        className={cn(
          "tpb-parallax-front relative mx-auto grid max-w-page gap-x-12 gap-y-6 px-4 sm:px-6",
          scene
            ? "pb-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center"
            : "pb-10 sm:pb-12",
        )}
      >
        <div
          className={cn(
            "flex max-w-lesson min-w-0 flex-col items-start gap-4",
            scene && "pb-4 lg:pb-14",
          )}
        >
          {breadcrumbs ? (
            <Breadcrumbs className="tpb-in pt-6" items={breadcrumbs} />
          ) : (
            <span aria-hidden="true" className="h-6 sm:h-8" />
          )}
          {/* The h1 style drops to 30px below 640px wide (design-system note). */}
          <h1 id={titleId} className="m-0 font-display text-h1 max-sm:text-[30px]/[38px]">
            {words.map((word, index) => (
              <span key={`${word}-${index}`}>
                {index > 0 && " "}
                <span className="tpb-word" style={delay(0.05 + index * 0.05)}>
                  {word}
                </span>
              </span>
            ))}
          </h1>
          {lead && (
            <p className="tpb-in m-0 text-lesson" style={delay(after)}>
              {lead}
            </p>
          )}
          {children && (
            <div
              className="tpb-in flex flex-wrap items-center gap-x-3 gap-y-2 text-small text-text-muted"
              style={delay(after + 0.08)}
            >
              {children}
            </div>
          )}
        </div>
        {scene}
      </header>
    </div>
  );
}
