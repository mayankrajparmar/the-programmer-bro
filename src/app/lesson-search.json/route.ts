import { isLive } from "@/config/site-mode";
import { getLessonSearchIndex } from "@/features/learn";

/*
 * The word index behind "Ask a question" on the home page, fetched when a visitor starts
 * typing. Built once at build time; the matching runs in the browser, so questions stay there.
 */
export function GET() {
  if (!isLive) return new Response("Not found", { status: 404 });
  return Response.json(getLessonSearchIndex(), { headers: { "X-Robots-Tag": "noindex" } });
}
