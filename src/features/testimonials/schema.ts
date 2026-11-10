import { z } from "zod";

/** content/testimonials.json: real quotes from learners, each added with their permission. */
export const TestimonialsFileSchema = z
  .object({
    $comment: z.string().optional(),
    testimonials: z.array(
      z
        .object({
          id: z.string().regex(/^[a-z0-9-]+$/),
          /** In the person's own words. */
          quote: z.string().min(20).max(400),
          name: z.string().min(1),
          /** What they do, e.g. "Frontend developer" or "Final-year student". */
          role: z.string().min(1).optional(),
          /** Their public profile or the post the quote comes from. */
          url: z.url({ protocol: /^https$/ }).optional(),
        })
        .strict(),
    ),
  })
  .strict()
  .refine(
    ({ testimonials }) => new Set(testimonials.map((item) => item.id)).size === testimonials.length,
    { message: "testimonial ids must be unique" },
  );

export type Testimonial = z.infer<typeof TestimonialsFileSchema>["testimonials"][number];
