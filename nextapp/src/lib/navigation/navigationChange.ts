// Tells the navigation tree, which loads each level once, that entities of the
// server have changed.

const EVENT = "nextlabis:navigation-change";

/** Call it in the browser after an entity was created, renamed, moved, … */
export function announceNavigationChange(): void {
  window.dispatchEvent(new Event(EVENT));
}

/** @returns Stops listening */
export function onNavigationChange(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
