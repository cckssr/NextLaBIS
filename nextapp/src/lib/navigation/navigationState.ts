import type { NavigationSort } from "./model";

/** What the side navigation remembers in this browser. */
export interface NavigationState {
  sort: NavigationSort;
  /** Levels and sections that were opened or closed, by their value. */
  expanded: Record<string, boolean>;
}

const STATE_KEY = "nextlabis-navigation";
const OPEN_KEY = "nextlabis-navigation-open";
const SORTS: NavigationSort[] = ["changed", "created", "name"];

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
  if (SORTS.includes(sort as NavigationSort)) {
    state.sort = sort as NavigationSort;
  }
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
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not remembered.
  }
}

export function readNavigationState(): Partial<NavigationState> {
  return parseNavigationState(read(STATE_KEY));
}

export function writeNavigationState(state: NavigationState): void {
  write(STATE_KEY, JSON.stringify(state));
}

/** Whether the side navigation was open. */
export function readNavigationOpen(): boolean {
  return read(OPEN_KEY) === "true";
}

export function writeNavigationOpen(open: boolean): void {
  write(OPEN_KEY, String(open));
}
