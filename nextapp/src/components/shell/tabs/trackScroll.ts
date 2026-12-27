/** Input of the user that means "I scroll myself now". */
const USER_INPUT = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

/**
 * Scrolls the window to where the user left a page, and reports how far it is
 * scrolled from then on.
 *
 * While the page loads, its outline can be too short for that place. The window
 * then follows as the content grows, until it is there or the user scrolls;
 * positions on the way are not reported, or the place would be lost.
 *
 * @param start Where the user left the page; `null` leaves the window as it is
 * @returns Stops both
 */
export function trackScroll(
  start: number | null,
  onScroll: (top: number) => void,
): () => void {
  let goal = start;
  const approach = () => {
    if (goal === null) return;
    window.scrollTo({ top: goal, behavior: "instant" });
    // Browsers round the position.
    if (Math.abs(window.scrollY - goal) <= 1) goal = null;
  };
  const giveUp = () => {
    goal = null;
  };
  const report = () => {
    if (goal === null) onScroll(window.scrollY);
  };

  approach();
  const observer = new ResizeObserver(approach);
  observer.observe(document.body);
  window.addEventListener("scroll", report, { passive: true });
  for (const type of USER_INPUT)
    window.addEventListener(type, giveUp, { passive: true });
  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", report);
    for (const type of USER_INPUT) window.removeEventListener(type, giveUp);
  };
}
