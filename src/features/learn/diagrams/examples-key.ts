/*
 * The answer key for Prompt Engineering lesson 4's sorting test: the label each of the 20
 * made-up support messages in content/prompt-lab/examples.json should get, in order. It was
 * written and committed before the prompt lab ran, so it can't have been fitted to the replies.
 */

export const LABELS = [
  "Late delivery",
  "Wrong or missing item",
  "Payment or refund",
  "Food quality",
  "App or account",
] as const;

export type SupportLabel = (typeof LABELS)[number];

export const ANSWER_KEY: readonly SupportLabel[] = [
  "Late delivery", // 1. Ordered at 8, it's 9:15 and the rider is still "on the way"
  "Wrong or missing item", // 2. Got veg biryani, ordered chicken biryani
  "Payment or refund", // 3. Money deducted twice
  "Food quality", // 4. The paneer was sour
  "App or account", // 5. OTP not coming, can't log in
  "Wrong or missing item", // 6. Raita and gulab jamun missing
  "Payment or refund", // 7. Refund not received after 5 days
  "Late delivery", // 8. Waiting 40 minutes (Hinglish)
  "Food quality", // 9. The dosa was cold and soggy
  "App or account", // 10. App crashes on the cart
  "Food quality", // 11. A hair in the dal makhani
  "Late delivery", // 12. 25 minutes became 70
  "Payment or refund", // 13. Coupon applied, full amount charged
  "Wrong or missing item", // 14. Someone else's order
  "App or account", // 15. Saved address keeps changing
  "Late delivery", // 16. Rider can't find the building, an hour late
  "Wrong or missing item", // 17. 1 roti came, paid for 4
  "Food quality", // 18. Food too salty to eat (Hinglish)
  "Payment or refund", // 19. UPI failed but money debited
  "App or account", // 20. Can't change phone number in the profile
];
