import { ArrowRight, BookOpen, ExternalLink, Library, Mail, Newspaper } from "lucide-react";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ReactNode } from "react";
import { SocialIcon } from "@/components/brand/social-icon";
import { buttonVariants } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { InlineCode } from "@/components/ui/code-block";
import { Card, CardBody, CardTitle } from "@/components/ui/card";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

/*
 * What the MDX in content/pages can use: Markdown mapped to the design system, plus
 * <Email /> (the contact address as a link), <ContactOptions /> (every way to reach us) and
 * <SiteSections /> (what's on the site, each with a way in).
 */

function Anchor({ href = "", children }: { href?: string; children?: ReactNode }) {
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
      className="text-accent-text underline underline-offset-[3px] hover:text-text"
    >
      {children}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

/** The contact address, as a mailto link. */
export function Email() {
  return <Anchor href={`mailto:${site.contactEmail}`}>{site.contactEmail}</Anchor>;
}

/** A card for each way to reach us: email first, then our social profiles. */
export function ContactOptions() {
  const options = [
    {
      key: "email",
      icon: <Mail aria-hidden className="size-5" />,
      title: "Email",
      body: "For corrections, questions, ideas and data requests. We reply within a few days.",
      href: `mailto:${site.contactEmail}`,
      action: site.contactEmail,
      external: false,
    },
    ...site.social.map((profile) => ({
      key: profile.label,
      icon: <SocialIcon label={profile.label} />,
      title: profile.label,
      body: `Follow along, or send us a message on ${profile.label}.`,
      href: profile.href,
      action: `Visit ${profile.label}`,
      external: true,
    })),
  ];
  return (
    // Wider than the text around it: on a wide screen the four sit side by side.
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 md:grid-cols-3 lg:w-[min(calc(100vw-48px),1152px)] lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
      {options.map(({ key, icon, title, body, href, action, external }, index) => (
        <li key={key} className={cn("min-w-0", index === 0 && "col-span-full lg:col-span-1")}>
          <Card className="h-full content-start gap-3">
            <span className="flex size-11 items-center justify-center rounded-md border border-border bg-surface-raised">
              {icon}
            </span>
            <CardTitle as="h2">{title}</CardTitle>
            <CardBody className="text-body">{body}</CardBody>
            <div>
              <a
                href={href}
                {...(external ? { target: "_blank", rel: "noopener me" } : {})}
                className={buttonVariants(
                  { variant: index === 0 ? "primary" : "secondary" },
                  cn("group max-w-full px-5", !external && "[overflow-wrap:anywhere]"),
                )}
              >
                {action}
                {external && (
                  <>
                    <span className="sr-only"> (opens in a new tab)</span>
                    <ExternalLink aria-hidden className="size-4" />
                  </>
                )}
              </a>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

const SECTIONS = [
  {
    icon: BookOpen,
    title: "Lessons",
    href: "/learn",
    body: "They start from zero and go all the way to expert level. Each one covers one idea in a few minutes, with examples from everyday life.",
    more: "A quiz after every lesson explains each answer, right or wrong, so you learn from the mistakes too.",
  },
  {
    icon: Newspaper,
    title: "AI news",
    href: "/news",
    body: "The day's important stories in plain English, summarised in a few sentences, each linked to its source.",
  },
  {
    icon: Library,
    title: "Resources",
    href: "/resources",
    body: "Hand-picked courses, videos, papers and tools, each with a note on why it's worth your time.",
  },
];

/** What's on the site: lessons first and widest, then news and resources. */
export function SiteSections() {
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
      {SECTIONS.map(({ icon: Icon, title, href, body, more }) => (
        <li key={href} className={cn("grid min-w-0", more && "sm:col-span-2")}>
          <Link
            href={href}
            className="tpb-lift group grid content-start gap-3 rounded-lg border border-border bg-surface p-4 text-text no-underline transition-[border-color,translate] duration-200 ease-tpb hover:border-amber hover:text-text sm:p-6"
          >
            <span className="flex items-center gap-3">
              <span className="flex size-11 flex-none items-center justify-center rounded-md border border-border bg-surface-raised text-accent-text">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex-auto font-display text-title">{title}</span>
              <ArrowRight
                aria-hidden
                className="size-4 text-accent-text transition-transform duration-200 ease-tpb group-hover:translate-x-[3px]"
              />
            </span>
            <span>{body}</span>
            {more && <span className="text-text-muted">{more}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export const pageComponents: MDXComponents = {
  h2: ({ id, children }) => (
    <h2 id={id} className="scroll-mt-6 font-display text-h2">
      {children}
    </h2>
  ),
  h3: ({ children }) => <h3 className="font-display text-h3">{children}</h3>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  a: Anchor,
  code: ({ children }) => <InlineCode>{children}</InlineCode>,
  ul: ({ children }) => <ul className="tpb-list">{children}</ul>,
  ol: ({ children }) => <ol className="tpb-list list-decimal">{children}</ol>,
  Callout: ({ kind, title, children }) => (
    <Callout kind={kind} title={title}>
      {children}
    </Callout>
  ),
  Email,
  ContactOptions,
  SiteSections,
};
