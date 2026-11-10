import { Card, CardBody, CardFooter, CardLink, CardMeta, CardTitle } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { TOPIC_LABELS } from "../topics";
import type { NewsView } from "../view";

/**
 * One story: topic and date, our headline and summary, and a link to the source. `lead` is
 * the day's main story, set larger; `compact` leaves the summary out, for a short list
 * beside it.
 */
export function NewsCard({
  story,
  size = "regular",
  spot = false,
}: {
  story: NewsView;
  size?: "regular" | "lead" | "compact";
  spot?: boolean;
}) {
  return (
    <Card interactive spot={spot} className="flex h-full flex-col">
      <CardMeta>
        <Tag tone={story.tag}>{TOPIC_LABELS[story.tag]}</Tag>
        <time dateTime={story.publishedAt}>{story.date}</time>
      </CardMeta>
      <CardTitle as="h3" className={size === "lead" ? "sm:text-h3" : undefined}>
        {story.title}
      </CardTitle>
      {size !== "compact" && (
        <CardBody className={size === "lead" ? "sm:text-lesson" : undefined}>
          {story.summary}
        </CardBody>
      )}
      <CardFooter className="mt-auto flex-wrap gap-y-1">
        <span>Source: {story.sourceName}</span>
        <CardLink href={story.url} label={`Read source: ${story.title}`} stretch>
          Read source
        </CardLink>
      </CardFooter>
    </Card>
  );
}
