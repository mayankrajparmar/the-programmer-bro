import { ArrowRight, Newspaper } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { InView } from "@/components/ui/in-view";
import { Spotlight } from "@/components/ui/spotlight";
import { NewsCard, toNewsView, type NewsItem } from "@/features/news";
import { stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The three newest approved stories, with a link to the rest: the newest as the lead, with
 * its summary, and the two before it as a short list beside it.
 */
export function LatestNews({ items, className }: { items: NewsItem[]; className?: string }) {
  const stories = items.slice(0, 3).map(toNewsView);
  return (
    <InView as="section" aria-labelledby="news-title" className={className}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="news-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
            Latest AI news
          </h2>
          <p className="tpb-rise m-0 text-text-muted" style={stagger(1)}>
            Summarised in plain English, each story linked to its source.
          </p>
        </div>
        <Link
          href="/news"
          className={buttonVariants({ variant: "ghost" }, "group text-text max-sm:hidden")}
        >
          All AI news
          <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
        </Link>
      </div>

      {stories.length > 0 ? (
        <Spotlight>
          <ul className="m-0 grid list-none gap-6 p-0 lg:grid-cols-12">
            {stories.map((story, index) => (
              <li
                key={story.id}
                className={cn(
                  "tpb-rise-card grid min-w-0",
                  index > 0 && "lg:col-span-5",
                  index === 0 && (stories.length > 1 ? "lg:col-span-7" : "lg:col-span-12"),
                  index === 0 && stories.length > 2 && "lg:row-span-2",
                )}
                style={stagger(index + 2)}
              >
                <NewsCard story={story} size={index === 0 ? "lead" : "compact"} spot />
              </li>
            ))}
          </ul>
        </Spotlight>
      ) : (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-4 sm:p-6">
          <span className="flex size-11 flex-none items-center justify-center rounded-md border border-border bg-surface-raised text-text-muted">
            <Newspaper aria-hidden className="size-5" />
          </span>
          <p className="m-0 min-w-0 flex-1">
            The first stories arrive soon: the day&apos;s AI news, summarised in plain English.
          </p>
        </div>
      )}

      <div className="mt-6 flex justify-center sm:hidden">
        <Link href="/news" className={buttonVariants({ variant: "ghost" }, "group text-text")}>
          All AI news
          <ArrowRight aria-hidden className="size-4 group-hover:translate-x-[3px]" />
        </Link>
      </div>
    </InView>
  );
}
