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
  writeCookie(NAVIGATION_OPEN_COOKIE, String(open));
}

/** Also a cookie, for the same reason. */
export const NAVIGATION_WIDTH_COOKIE = "nextlabis-navigation-width";

/** In pixels. The narrowest leaves the sort control some space, the widest leaves room on tablets. */
export const NAVIGATION_WIDTH = { default: 340, min: 320, max: 500 };

/** `undefined` if nothing valid was stored. */
export function parseNavigationWidth(
  value: string | undefined,
): number | undefined {
  const width = Number(value);
  return width >= NAVIGATION_WIDTH.min && width <= NAVIGATION_WIDTH.max
    ? width
    : undefined;
}

export function writeNavigationWidth(width: number): void {
  writeCookie(NAVIGATION_WIDTH_COOKIE, String(Math.round(width)));
}

/**
 * Whether tabs were open, so that the server leaves room for them. Ends with
 * the browser session, like the tabs.
 */
export const HAS_TABS_COOKIE = "nextlabis-has-tabs";

export function writeHasTabs(hasTabs: boolean): void {
  writeCookie(HAS_TABS_COOKIE, String(hasTabs), "session");
}

function writeCookie(
  name: string,
  value: string,
  lifetime: "year" | "session" = "year",
): void {
  const maxAge = lifetime === "year" ? "; max-age=31536000" : "";
  document.cookie = `${name}=${value}; path=/${maxAge}; samesite=lax`;
}
