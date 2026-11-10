import { Quote } from "lucide-react";
import { Card } from "@/components/ui/card";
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
 * What learners say, one card per quote, in columns that let short and long quotes sit
 * together. Renders nothing when there are no quotes to show; sample cards carry a label.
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
    <section aria-labelledby="voices-title" className={className}>
      <h2 id="voices-title" className="m-0 mb-2 font-display text-h2">
        What learners say
      </h2>
      <p className="m-0 mb-6 text-text-muted">
        {sample
          ? "Sample cards, shown on previews only. The live site hides this section until real quotes are added."
          : "In their own words, shared with their permission."}
      </p>

      <Spotlight>
        <ul className="m-0 list-none columns-1 gap-6 p-0 md:columns-2 lg:columns-3">
          {items.map((item, index) => (
            <li key={item.id} className="tpb-reveal mb-6 break-inside-avoid" style={stagger(index)}>
              <Card as="div" spot className="gap-4">
                <div className="flex items-center justify-between gap-3">
                  <Quote aria-hidden className="size-6 text-accent-text" />
                  {sample && <Tag>Sample</Tag>}
                </div>
                <figure className="m-0 grid gap-4">
                  <blockquote className="m-0 text-lesson text-text">{item.quote}</blockquote>
                  <figcaption className="flex items-center gap-3">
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
                  </figcaption>
                </figure>
              </Card>
            </li>
          ))}
        </ul>
      </Spotlight>
    </section>
  );
}
