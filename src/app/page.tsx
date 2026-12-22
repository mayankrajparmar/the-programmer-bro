import { SiteShell } from "@/components/layout/site-shell";
import { isLive } from "@/config/site-mode";
import { ComingSoonPage } from "@/features/coming-soon";
import { HomePage, SUGGESTED_QUESTIONS } from "@/features/home";
import {
  getComingNext,
  getLessonMap,
  getLessonSearchIndex,
  getTracks,
  trackStatus,
} from "@/features/learn";
import { getLatestNews } from "@/features/news";
import { getTestimonials } from "@/features/testimonials";
import { searchTextMap } from "@/lib/text-map";

/* Prerendered from content files and cached news; refreshed when a story is approved. */
export const ensureStatic = "navigation";

/** "/": the home page once the site is live, the coming-soon page until then. */
export default async function Page() {
  if (!isLive) return <ComingSoonPage />;
  return (
    <SiteShell>
      <HomePage
        tracks={getTracks().filter((track) => trackStatus(track.lessons) !== "planned")}
        map={getLessonMap()}
        suggestions={SUGGESTED_QUESTIONS.map((question) => ({
          question,
          matches: searchTextMap(getLessonSearchIndex(), question),
        }))}
        news={await getLatestNews()}
        upcoming={getComingNext()}
        testimonials={getTestimonials()}
      />
    </SiteShell>
  );
}
