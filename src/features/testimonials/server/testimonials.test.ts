import { describe, expect, it } from "vitest";
import { TestimonialsFileSchema } from "../schema";
import { pickTestimonials, readTestimonials, SAMPLE_TESTIMONIALS } from "./testimonials";

const real = {
  id: "asha",
  quote: "The tokens lesson finally made context windows click for me.",
  name: "Asha",
};

describe("testimonials", () => {
  it("reads content/testimonials.json", () => {
    expect(Array.isArray(readTestimonials())).toBe(true);
  });

  it("shows real quotes wherever there are some", () => {
    expect(pickTestimonials([real], false)).toEqual({ items: [real], sample: false });
    expect(pickTestimonials([real], true)).toEqual({ items: [real], sample: false });
  });

  it("shows nothing on the live site while there are no real quotes", () => {
    expect(pickTestimonials([], false)).toEqual({ items: [], sample: true });
  });

  it("shows labelled samples on previews while there are no real quotes", () => {
    const { items, sample } = pickTestimonials([], true);
    expect(sample).toBe(true);
    expect(items).toBe(SAMPLE_TESTIMONIALS);
  });

  it("has samples that say what they are and name nobody", () => {
    for (const item of SAMPLE_TESTIMONIALS) {
      expect(item.quote.toLowerCase()).toContain("sample");
      expect(item.name).toBe("Learner's name");
      expect(item.id).toMatch(/^sample-/);
    }
    expect(TestimonialsFileSchema.safeParse({ testimonials: SAMPLE_TESTIMONIALS }).success).toBe(
      true,
    );
  });

  it("rejects a quote that is too short, a repeated id or a link that isn't https", () => {
    const parse = (testimonials: unknown[]) =>
      TestimonialsFileSchema.safeParse({ testimonials }).success;
    expect(parse([real])).toBe(true);
    expect(parse([{ ...real, quote: "Nice." }])).toBe(false);
    expect(parse([real, real])).toBe(false);
    expect(parse([{ ...real, url: "http://example.com/post" }])).toBe(false);
  });
});
