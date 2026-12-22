import { MessageSquarePlus } from "lucide-react";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { Spotlight } from "@/components/ui/spotlight";
import { Scene } from "@/features/scenes";
import type { ResourceView } from "../server/resources";
import { ResourceBrowser } from "./resource-browser";

const SHELVES = 2;

/** /resources: hand-picked courses, videos, papers, tools and books, filterable by level and type. */
export function ResourcesPage({ resources }: { resources: ResourceView[] }) {
  const perShelf = Math.ceil(resources.length / SHELVES);
  const shelves = Array.from({ length: SHELVES }, (_, shelf) =>
    resources.slice(shelf * perShelf, (shelf + 1) * perShelf).map((resource) => ({
      label: resource.title,
      note: `${resource.type}, ${resource.level.toLowerCase()}`,
      href: `#resource-${resource.id}`,
      elsewhere: resource.url,
      kind: resource.type,
    })),
  );
  return (
    <>
      <PageHero
        title="Resources"
        lead="Hand-picked courses, videos, papers and tools worth your time, each with a note on why and which lesson it pairs with."
        scene={
          <Scene
            name="bookshelf"
            data={{ shelves }}
            className="h-[300px] sm:h-[380px] lg:h-[440px]"
            caption="Everything on this page, easiest at the top left. Press one to find it below."
          />
        }
      />
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Spotlight>
          <ResourceBrowser resources={resources} />
        </Spotlight>

        <p className="mt-12 mb-0 flex flex-wrap items-center justify-center gap-2 text-small text-text-muted">
          <MessageSquarePlus aria-hidden className="size-4" />
          <span>
            Know something better?{" "}
            <Link
              href="/contact"
              className="text-accent-text underline underline-offset-[3px] hover:text-text"
            >
              Tell us about it
            </Link>
            .
          </span>
        </p>
      </div>
    </>
  );
}
