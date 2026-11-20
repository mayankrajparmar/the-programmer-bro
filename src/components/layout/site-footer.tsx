import Link from "next/link";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { SocialIcon } from "@/components/brand/social-icon";
import { buttonVariants } from "@/components/ui/button";
import { InView } from "@/components/ui/in-view";
import { FOOTER_GROUPS } from "@/config/navigation";
import { site } from "@/config/site";
import { stagger } from "@/lib/motion";
import { FooterCredits } from "./footer-credits";

const linkClass =
  "tpb-underline inline-flex min-h-11 items-center text-text no-underline hover:text-text";

const headingClass = "m-0 mb-1 font-display text-label text-text-muted";

/**
 * The foot of every page: who we are and where to follow us, the site's sections and pages
 * in three columns, then the credits.
 */
export function SiteFooter() {
  return (
    <footer className="relative mt-16 bg-surface">
      <div aria-hidden="true" className="tpb-edge" />
      <InView className="mx-auto grid max-w-page gap-10 px-4 pt-10 pb-8 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="tpb-rise flex max-w-[400px] flex-col items-start gap-4">
          <BrandLockup href="/" />
          <p className="m-0 text-text-muted">
            Free lessons that teach AI from the basics to expert level, in plain English.
          </p>
          {site.social.length > 0 && (
            <ul aria-label="Follow us" className="m-0 flex list-none flex-wrap gap-2 p-0">
              {site.social.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="me noopener"
                    aria-label={`${link.label} (opens in a new tab)`}
                    title={link.label}
                    className={buttonVariants(
                      { variant: "secondary" },
                      "size-11 bg-bg p-0 text-text hover:border-amber hover:text-accent-text",
                    )}
                  >
                    <SocialIcon label={link.label} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {FOOTER_GROUPS.map((group, index) => (
            <div key={group.title} className="tpb-rise" style={stagger(index + 1)}>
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
      </InView>

      <div className="border-t border-border">
        <FooterCredits className="mx-auto max-w-page px-4 py-4 sm:px-6" />
      </div>
    </footer>
  );
}
