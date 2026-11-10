import type { Metadata } from "next";
import { seoMetadata } from "@/features/seo";
import { compileMdx } from "@/lib/mdx";
import { PageHero } from "@/components/layout/page-hero";
import { delay } from "@/lib/motion";
import type { PageSlug } from "../schema";
import { getPage } from "../server/pages";
import { pageComponents } from "./page-components";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Title, description, canonical URL and share card for a page, from its frontmatter. */
export function pageMetadata(slug: PageSlug): Metadata {
  const { frontmatter } = getPage(slug);
  return seoMetadata({
    title: frontmatter.title,
    description: frontmatter.description,
    path: `/${slug}`,
  });
}

/** About, Privacy, Terms, AI-content disclaimer and Contact: a heading, a date and prose. */
export function ContentPage({ slug }: { slug: PageSlug }) {
  const { frontmatter, body } = getPage(slug);
  const { Content } = compileMdx(body);
  return (
    <>
      <PageHero title={frontmatter.title} titleId="page-title" lead={frontmatter.description}>
        <span>
          Last updated{" "}
          <time dateTime={frontmatter.lastUpdated}>
            {dateFormat.format(new Date(`${frontmatter.lastUpdated}T00:00:00Z`))}
          </time>
        </span>
      </PageHero>
      <div className="mx-auto max-w-page px-4 pt-8 sm:px-6 sm:pt-10">
        <article
          aria-labelledby="page-title"
          className="tpb-prose tpb-in max-w-lesson"
          style={delay(0.3)}
        >
          <Content components={pageComponents} />
        </article>
      </div>
    </>
  );
}
