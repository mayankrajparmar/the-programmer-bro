import { PageHero } from "@/components/layout/page-hero";
import { Spotlight } from "@/components/ui/spotlight";
import { toNewsView, type NewsItem } from "../view";
import { NewsBrowser } from "./news-browser";

/** /news: approved AI stories in plain English, grouped by day, filterable by topic. */
export function NewsPage({ items }: { items: NewsItem[] }) {
  return (
    <>
      <PageHero
        title="AI News"
        lead="The day's AI news in plain English, picked and summarised for developers and students. Every item links to its source."
      />
      <Spotlight className="mx-auto max-w-page px-4 sm:px-6">
        <NewsBrowser stories={items.map(toNewsView)} />
      </Spotlight>
    </>
  );
}
