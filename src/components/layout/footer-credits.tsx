import { Fragment } from "react";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

const CREDIT = ["Built", "token", "by", "token"];

/** The bottom line of every footer: copyright, and who built the site. */
export function FooterCredits({
  align = "between",
  className,
}: {
  /** "between" spreads the two parts apart (site footer); "center" keeps them together. */
  align?: "between" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-text-muted",
        align === "between" ? "justify-between" : "justify-center text-center",
        className,
      )}
    >
      <p className="m-0">© 2026 {site.name}</p>
      {align === "center" && (
        <span aria-hidden="true" className="max-sm:hidden">
          ·
        </span>
      )}
      <p className="group m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
        {/* "Built token by token", set as the token chips the lessons use. */}
        <span className="inline-flex items-center gap-1">
          {CREDIT.map((word, index) => (
            <Fragment key={index}>
              {index > 0 && " "}
              <span
                className={cn(
                  "rounded-sm border px-1.5 font-mono text-caption text-text",
                  "transition-colors duration-200 ease-tpb group-hover:border-amber group-hover:bg-amber-subtle",
                  index % 2 === 0
                    ? "border-amber bg-amber-subtle"
                    : "border-border-strong bg-surface-raised",
                )}
                style={{ transitionDelay: `${index * 60}ms` }}
              >
                {word}
              </span>
            </Fragment>
          ))}
        </span>{" "}
        <span>
          by{" "}
          <a
            href={site.author.url}
            rel="author"
            className="text-text underline underline-offset-4 hover:text-accent-text"
          >
            {site.author.name}
          </a>
        </span>
      </p>
    </div>
  );
}
