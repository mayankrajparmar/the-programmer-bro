import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { showInternalPages } from "@/config/site-mode";
import { type Testimonial, TestimonialsFileSchema } from "../schema";

const FILE = path.join(process.cwd(), "content", "testimonials.json");

/**
 * Stand-ins for the design, never for a person: they say plainly what they are, and they
 * show only on previews and local builds, and only while there are no real quotes.
 */
export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  {
    id: "sample-1",
    quote: "This is a sample card. A learner's own words will go here once someone sends them.",
    name: "Learner's name",
    role: "What they do",
  },
  {
    id: "sample-2",
    quote:
      "A longer sample, to show how a card grows with its text. Real quotes are added to content/testimonials.json, with the person's permission, and are never written for them.",
    name: "Learner's name",
    role: "What they do",
  },
  {
    id: "sample-3",
    quote: "A short sample, for a quote of a line or two.",
    name: "Learner's name",
  },
];

export interface TestimonialList {
  items: Testimonial[];
  /** True when `items` are the labelled samples, not real quotes. */
  sample: boolean;
}

/** The quotes in content/testimonials.json. Throws (failing the build) if the file is invalid. */
export function readTestimonials(): Testimonial[] {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(FILE, "utf8"));
  } catch (error) {
    throw new Error(`content/testimonials.json: not valid JSON (${(error as Error).message})`);
  }
  const parsed = TestimonialsFileSchema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(file)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`content/testimonials.json: ${issues}`);
  }
  return parsed.data.testimonials;
}

/**
 * What the home page shows: the real quotes if there are any; otherwise nothing on the live
 * site, and the labelled samples where internal pages show (previews and local builds).
 */
export function pickTestimonials(
  real: Testimonial[],
  showSamples: boolean = showInternalPages,
): TestimonialList {
  if (real.length > 0) return { items: real, sample: false };
  return { items: showSamples ? SAMPLE_TESTIMONIALS : [], sample: true };
}

export function getTestimonials(): TestimonialList {
  return pickTestimonials(readTestimonials());
}
