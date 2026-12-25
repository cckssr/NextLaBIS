import type { NavigationSort } from "./model";

/** What the side navigation remembers in this browser. */
export interface NavigationState {
  sort: NavigationSort;
  /** Levels and sections that were opened or closed, by their value. */
  expanded: Record<string, boolean>;
}

const STATE_KEY = "nextlabis-navigation";

/**
 * A cookie, so that the server renders the page beside the open navigation.
 * With `localStorage` the page would jump after loading.
 */
export const NAVIGATION_OPEN_COOKIE = "nextlabis-navigation-open";

function isSort(value: unknown): value is NavigationSort {
  if (typeof value !== "object" || value === null) return false;
  const { by, direction } = value as Record<string, unknown>;
  return (
    ["changed", "created", "name"].includes(by as string) &&
    ["asc", "desc"].includes(direction as string)
  );
}

/** Reads what was stored; anything unknown, e.g. of an older version, is left out. */
export function parseNavigationState(
  json: string | null,
): Partial<NavigationState> {
  let stored: unknown;
  try {
    stored = JSON.parse(json ?? "null");
  } catch {
    return {};
  }
  if (typeof stored !== "object" || stored === null) return {};
  const { sort, expanded } = stored as Record<string, unknown>;
  const state: Partial<NavigationState> = {};
  if (isSort(sort)) state.sort = sort;
  if (typeof expanded === "object" && expanded !== null) {
    state.expanded = Object.fromEntries(
      Object.entries(expanded).filter(
        (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
      ),
    );
  }
  return state;
}

/** Storage can be blocked or full; the navigation then starts as new. */
export function readNavigationState(): Partial<NavigationState> {
  try {
    return parseNavigationState(localStorage.getItem(STATE_KEY));
  } catch {
    return {};
  }
}

export function writeNavigationState(state: NavigationState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Not remembered.
  }
}

/** Only for wide screens; on small ones it always starts closed. */
export function writeNavigationOpen(open: boolean): void {
  document.cookie = `${NAVIGATION_OPEN_COOKIE}=${open}; path=/; max-age=31536000; samesite=lax`;
}
