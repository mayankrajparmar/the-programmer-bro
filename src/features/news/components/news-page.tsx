import { PageHero } from "@/components/layout/page-hero";
import { Spotlight } from "@/components/ui/spotlight";
import { Scene } from "@/features/scenes";
import { TOPIC_LABELS } from "../topics";
import { toNewsView, type NewsItem } from "../view";
import { NewsBrowser } from "./news-browser";

/** How many of the latest stories the ring in the hero carries, and how few would look bare. */
const RING = { most: 8, fewest: 3 };

/** /news: approved AI stories in plain English, grouped by day, filterable by topic. */
export function NewsPage({ items }: { items: NewsItem[] }) {
  const ring = items.slice(0, RING.most);
  return (
    <>
      <PageHero
        title="AI News"
        lead="The day's AI news in plain English, picked and summarised for developers and students. Every item links to its source."
        scene={
          ring.length >= RING.fewest && (
            <Scene
              name="headlines"
              data={{
                stories: ring.map((item) => ({
                  label: item.title,
                  href: `#story-${item.id}`,
                  elsewhere: item.url,
                  topic: TOPIC_LABELS[item.tag],
                  source: item.sourceName,
                })),
              }}
              className="h-[260px] sm:h-[340px] lg:h-[380px]"
              caption="The latest headlines. Press one to read the short version below."
            />
          )
        }
      />
      <Spotlight className="mx-auto max-w-page px-4 sm:px-6">
        <NewsBrowser stories={items.map(toNewsView)} />
      </Spotlight>
    </>
  );
}
