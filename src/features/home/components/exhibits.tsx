import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { InView } from "@/components/ui/in-view";
import { getTracks, type LessonSummary, PROMPT_JOURNEY, type Track } from "@/features/learn";
import { stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { COMPARE_DATE, COMPARE_LESSON, COMPARE_MODEL, COMPARED_PROMPTS } from "../compare";
import { STAGES } from "../machine";
import { PromptCompare } from "./prompt-compare";
import { PromptMachine, type StageLessons } from "./prompt-machine";

const publishedLesson = (tracks: readonly Track[], slug: string): LessonSummary | undefined =>
  tracks.flatMap((track) => track.lessons).find((item) => item.slug === slug && item.published);

/** The published lesson behind each stage of the prompt machine, for its "read more" links. */
function stageLessons(track: Track | undefined): StageLessons {
  const lessons: StageLessons = {};
  for (const stage of STAGES) {
    const lesson = track && publishedLesson([track], stage.lesson);
    if (lesson)
      lessons[stage.id] = { href: lesson.href, number: lesson.number, title: lesson.title };
  }
  return lessons;
}

/** Words on one side, a working exhibit on the other. */
function Exhibit({
  title,
  link,
  flip = false,
  figure,
  children,
}: {
  title: string;
  link?: { href: string; label: string };
  flip?: boolean;
  figure: ReactNode;
  children: ReactNode;
}) {
  return (
    <InView
      className={cn(
        "grid items-center gap-x-12 gap-y-6",
        flip
          ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
          : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
      )}
    >
      <div className={cn("grid content-start justify-items-start gap-3", flip && "lg:order-2")}>
        <h3 className="tpb-rise-mask m-0 font-display text-h3">{title}</h3>
        <p className="tpb-rise m-0 max-w-[480px]" style={stagger(1)}>
          {children}
        </p>
        {link && (
          <Link
            href={link.href}
            className="tpb-rise group inline-flex min-h-11 items-center gap-1 font-display text-label text-accent-text no-underline hover:underline"
            style={stagger(2)}
          >
            {link.label}
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-200 ease-tpb group-hover:translate-x-[3px]"
            />
          </Link>
        )}
      </div>
      <div className="tpb-rise-card min-w-0" style={stagger(2)}>
        {figure}
      </div>
    </InView>
  );
}

/**
 * Two real model runs to play with, one from each track: a model predicting the next word,
 * and the same request asked two ways.
 */
export function Exhibits({ className }: { className?: string }) {
  const tracks = getTracks();
  const inside = tracks.find((track) => track.slug === "how-ai-works");
  const compare = publishedLesson(tracks, COMPARE_LESSON);

  return (
    <section aria-labelledby="exhibits-title" className={className}>
      <InView className="mb-10">
        <h2 id="exhibits-title" className="tpb-rise-mask m-0 mb-2 font-display text-h2">
          See it work before you read about it
        </h2>
        <p className="tpb-rise m-0 max-w-[640px] text-text-muted" style={stagger(1)}>
          The lessons are built on real model runs like these two, saved and played back.
        </p>
      </InView>

      <div className="grid gap-16">
        <Exhibit
          title="A model writes one token at a time"
          link={inside && { href: inside.href, label: `Open ${inside.title}` }}
          figure={<PromptMachine journey={PROMPT_JOURNEY} lessons={stageLessons(inside)} />}
        >
          Your prompt becomes tokens, the tokens become numbers, and the numbers pass through the
          model&apos;s layers until every possible next token has a chance. Step through each stage
          and open the lesson behind it.
        </Exhibit>
        <Exhibit
          flip
          title="A better prompt changes the answer"
          link={
            compare && { href: compare.href, label: `Lesson ${compare.number}: ${compare.title}` }
          }
          figure={
            <PromptCompare model={COMPARE_MODEL} ranOn={COMPARE_DATE} options={COMPARED_PROMPTS} />
          }
        >
          Same model, same request: a leave email. Told nothing else, it can only hand back a form
          to fill in. Give it the background and it writes the email. Switch between the two prompts
          and watch the blanks go.
        </Exhibit>
      </div>
    </section>
  );
}
