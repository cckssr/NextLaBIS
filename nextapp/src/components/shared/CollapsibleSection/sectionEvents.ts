/** Asks every collapsed section around an element to open. */
const REVEAL_EVENT = "nextlabis:reveal";

/** A section was opened or closed, or its headings changed. */
const TOGGLE_EVENT = "nextlabis:section-toggle";

/** On everything inside a collapsed section. */
export const COLLAPSED_CONTENT = "[data-section-content][hidden]";

/**
 * Opens the sections around `element`, or the section itself if `element` is
 * its heading. Afterwards the element can be focused and scrolled to at once.
 */
export function revealInSections(element: Element): void {
  element.dispatchEvent(new Event(REVEAL_EVENT, { bubbles: true }));
}

/** Returns a function that stops listening. */
export function onReveal(section: Element, listener: () => void): () => void {
  section.addEventListener(REVEAL_EVENT, listener);
  return () => section.removeEventListener(REVEAL_EVENT, listener);
}

export function announceSectionToggle(): void {
  document.dispatchEvent(new Event(TOGGLE_EVENT));
}

/** Returns a function that stops listening. */
export function onSectionToggle(listener: () => void): () => void {
  document.addEventListener(TOGGLE_EVENT, listener);
  return () => document.removeEventListener(TOGGLE_EVENT, listener);
}
