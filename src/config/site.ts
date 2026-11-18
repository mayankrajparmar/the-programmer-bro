/** Site-wide facts used by metadata, the sitemap and the pages. */

export interface SocialLink {
  label: "LinkedIn" | "X" | "Instagram" | "YouTube";
  href: string;
}

export const site = {
  name: "The Programmer Bro",
  shortName: "Programmer Bro",
  /** Canonical origin. Set NEXT_PUBLIC_SITE_URL on staging so its links point at itself. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://theprogrammerbro.in",
  tagline: "Learn how AI really works",
  description:
    "Free, bite-sized lessons on how AI and LLMs work, from the basics to expert level, with quizzes, daily AI news in plain English and hand-picked resources.",
  locale: "en_IN",
  /** For readers' questions, corrections and data requests. Shown on Contact, Privacy and Terms. */
  contactEmail: "contact@theprogrammerbro.in",
  /** Credited in every footer. */
  author: {
    name: "Mayank Raj Parmar",
    url: "https://me.theprogrammerbro.in",
  },
  /**
   * Our social profiles, in this order, wherever the site links to them: the footer (as
   * icons), Contact, the coming-soon page and the organisation's structured data. Add
   * YouTube here when that profile exists.
   */
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/company/theprogrammerbro/" },
    { label: "X", href: "https://x.com/programmerbroAI" },
    { label: "Instagram", href: "https://www.instagram.com/theprogrammerbro/" },
  ] as SocialLink[],
} as const;

/**
 * Only production may be indexed. Vercel sets VERCEL_ENV to "preview" on branch
 * deployments; elsewhere (local builds, CI) the site counts as production.
 */
export const allowIndexing = (process.env.VERCEL_ENV ?? "production") === "production";
