import type { Metadata } from "next";
import { seoMetadata } from "@/features/seo";
import { compileMdx } from "@/lib/mdx";
import { PageHero } from "@/components/layout/page-hero";
import { MobileTableOfContents, TableOfContents } from "@/components/ui/table-of-contents";
import { delay } from "@/lib/motion";
import { Scene, type Shape } from "@/features/scenes";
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

/** The 3D object that opens each page. */
const SCENES: Record<PageSlug, React.ReactNode> = {
  about: (
    <Scene
      name="keys"
      data={{ rows: [["Learn", "how"], ["AI", "really"], ["works"]] }}
      className="h-[260px] sm:h-[320px]"
      caption="A sentence the way a model writes it, one token at a time. Press a key."
    />
  ),
  contact: <PageSculpture shape="plane" />,
  privacy: <PageSculpture shape="padlock" />,
  terms: <PageSculpture shape="contract" />,
  "ai-content": <PageSculpture shape="checked" />,
};

/** On wide screens only: on a phone, people come to these pages to read or to write to us. */
function PageSculpture({ shape }: { shape: Shape }) {
  return (
    <div className="max-lg:hidden">
      <Scene name="sculpture" data={{ shape }} className="h-[290px]" />
    </div>
  );
}

/** Pages with fewer sections than this don't need a list of them. */
const CONTENTS_FROM = 3;

/**
 * About, Privacy, Terms, AI-content disclaimer and Contact: a heading, a date and prose, with
 * its sections listed beside it.
 */
export function ContentPage({ slug }: { slug: PageSlug }) {
  const { frontmatter, body } = getPage(slug);
  const { Content, headings } = compileMdx(body);
  const listed = headings.length >= CONTENTS_FROM;
  return (
    <>
      <PageHero
        title={frontmatter.title}
        titleId="page-title"
        lead={frontmatter.description}
        scene={SCENES[slug]}
      >
        <span>
          Last updated{" "}
          <time dateTime={frontmatter.lastUpdated}>
            {dateFormat.format(new Date(`${frontmatter.lastUpdated}T00:00:00Z`))}
          </time>
        </span>
      </PageHero>
      <div className="mx-auto flex max-w-page flex-wrap items-start gap-x-20 px-4 pt-8 sm:px-6 sm:pt-10">
        <article
          aria-labelledby="page-title"
          className="tpb-in max-w-lesson min-w-0 flex-[1_1_560px]"
          style={delay(0.3)}
        >
          {listed && (
            <div className="mb-8 lg:hidden">
              <MobileTableOfContents headings={headings} />
            </div>
          )}
          <div className="tpb-prose">
            <Content components={pageComponents} />
          </div>
        </article>
        {listed && (
          <aside
            className="tpb-in sticky top-6 ml-auto hidden w-60 flex-none self-start lg:block"
            style={delay(0.4)}
          >
            <TableOfContents headings={headings} />
          </aside>
        )}
      </div>
    </>
  );
}
