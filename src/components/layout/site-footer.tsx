import { ArrowUp, ExternalLink } from "lucide-react";
import Link from "next/link";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { buttonVariants } from "@/components/ui/button";
import { FOOTER_GROUPS } from "@/config/navigation";
import { site } from "@/config/site";
import { FooterCredits } from "./footer-credits";

const linkClass =
  "tpb-underline inline-flex min-h-11 items-center text-text no-underline hover:text-text";

const headingClass = "m-0 mb-1 font-display text-label text-text-muted";

/**
 * The foot of every page: who we are and where to follow us, the site's sections and pages
 * in three columns, then the credits and a way back to the top.
 */
export function SiteFooter() {
  return (
    <footer className="relative mt-16 bg-surface">
      <div aria-hidden="true" className="tpb-edge" />
      <div className="mx-auto grid max-w-page gap-10 px-4 pt-10 pb-8 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="flex max-w-[400px] flex-col items-start gap-4">
          <BrandLockup href="/" />
          <p className="m-0 text-text-muted">
            Free lessons that teach AI from the basics to expert level, in plain English.
          </p>
          {site.social.length > 0 && (
            <ul aria-label="Follow us" className="m-0 flex list-none flex-wrap gap-3 p-0">
              {site.social.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="me noopener"
                    className={buttonVariants({ variant: "secondary" }, "group bg-bg")}
                  >
                    {link.label} <span className="sr-only">(opens in a new tab)</span>
                    <ExternalLink
                      aria-hidden
                      className="size-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className={headingClass}>{group.title}</h2>
              <ul className="m-0 list-none p-0">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6">
          <FooterCredits className="flex-1 gap-x-6 py-2" />
          <a
            href="#top"
            className={buttonVariants({ variant: "ghost" }, "group -mr-3 text-text max-sm:-ml-3")}
          >
            Back to top
            <ArrowUp aria-hidden className="size-4 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
