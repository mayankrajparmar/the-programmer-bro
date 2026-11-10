/** Site navigation. Practice joins the main nav in Stage 2, between Learn and AI News. */

export interface NavLink {
  label: string;
  href: string;
}

export const MAIN_NAV: readonly NavLink[] = [
  { label: "Learn", href: "/learn" },
  { label: "AI News", href: "/news" },
  { label: "Resources", href: "/resources" },
];

/** The footer's columns: the main sections, then the pages in content/pages. */
export const FOOTER_GROUPS: readonly { title: string; links: readonly NavLink[] }[] = [
  { title: "Explore", links: MAIN_NAV },
  {
    title: "The site",
    links: [
      { label: "About", href: "/about" },
      { label: "AI-content disclaimer", href: "/ai-content" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

/** True when `pathname` is the section at `href` or a page inside it. */
export function isCurrentSection(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
