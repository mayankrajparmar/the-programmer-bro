import { Quote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Carousel } from "@/components/ui/carousel";
import { InView } from "@/components/ui/in-view";
import { Spotlight } from "@/components/ui/spotlight";
import { Tag } from "@/components/ui/tag";
import { stagger } from "@/lib/motion";
import type { TestimonialList } from "../server/testimonials";

/** The first letters of up to two words of a name, for the round badge beside it. */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/**
 * What learners say, as a carousel that moves on every five seconds: one quote in focus, its
 * neighbours peeking in from the sides. Renders nothing when there are no quotes to show; sample cards carry a label.
 */
export function Testimonials({
  testimonials: { items, sample },
  className,
}: {
  testimonials: TestimonialList;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <InView
      as="section"
      aria-labelledby="voices-title"
      aria-roledescription="carousel"
      className={className}
    >
      <Spotlight>
        <Carousel
          noun="quote"
          autoPlayMs={5000}
          rowClassName="tpb-rise-card [--i:2]"
          header={
            <>
              <h2 id="voices-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
                What learners say
              </h2>
              <p className="tpb-rise m-0 text-text-muted" style={stagger(1)}>
                {sample
                  ? "Sample cards, shown on previews only. The live site hides this section until real quotes are added."
                  : "In their own words, shared with their permission."}
              </p>
            </>
          }
          slides={items.map((item) => ({
            key: item.id,
            content: (
              <Card as="div" spot className="h-full content-between gap-6 sm:p-8">
                <div className="grid gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <Quote aria-hidden className="size-8 text-accent-text" />
                    {sample && <Tag>Sample</Tag>}
                  </div>
                  <blockquote className="m-0 text-lesson text-text">{item.quote}</blockquote>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-11 flex-none items-center justify-center rounded-pill border border-border-strong bg-surface-raised font-display text-label text-text"
                  >
                    {initials(item.name)}
                  </span>
                  <span className="grid min-w-0">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener"
                        className="tpb-underline justify-self-start font-display text-label text-text no-underline hover:text-text"
                      >
                        {item.name}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <span className="font-display text-label text-text">{item.name}</span>
                    )}
                    {item.role && <span className="text-small text-text-muted">{item.role}</span>}
                  </span>
                </div>
              </Card>
            ),
          }))}
        />
      </Spotlight>
    </InView>
  );
}
