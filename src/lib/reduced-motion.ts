/*
 * The visitor's "reduce motion" setting, for code that runs animations from script (the
 * stylesheet already switches CSS animations off). Read it with useSyncExternalStore, giving
 * `true` as the server value so a page prerenders in its resting state.
 */

const QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(QUERY).matches;
}

export function subscribeToReducedMotion(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Runs in the page head before the first paint: marks <html data-motion="on"> when the
 * visitor hasn't asked for reduced motion. Content waiting to rise in (tpb-rise) is hidden
 * only under that mark, so with reduced motion, or without script, nothing is ever hidden.
 */
export const motionInitScript = `(function(){try{if(window.matchMedia("(prefers-reduced-motion: no-preference)").matches)document.documentElement.dataset.motion="on"}catch(e){}})();`;
