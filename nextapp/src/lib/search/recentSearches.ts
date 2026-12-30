/** Enough to repeat a search of today; more would hide the tip below them. */
const MAX_STORED = 5;

/** People can share a browser (decision 19), and mock data has no user. */
const storageKey = (userId: string | undefined) =>
  `nextlabis-recent-searches:${userId ?? ""}`;

/** The texts searched for, the last one first. */
export function parseRecentSearches(json: string | null): string[] {
  try {
    const stored: unknown = JSON.parse(json ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((text) => typeof text === "string");
  } catch {
    return [];
  }
}

/** Puts the text first; it is in the list only once, in the last spelling. */
export function addRecentSearch(
  searches: readonly string[],
  text: string,
): string[] {
  const added = text.trim();
  const others = searches.filter(
    (other) => other.toLowerCase() !== added.toLowerCase(),
  );
  return [added, ...others].slice(0, MAX_STORED);
}

export function readRecentSearches(userId: string | undefined): string[] {
  try {
    return parseRecentSearches(localStorage.getItem(storageKey(userId)));
  } catch {
    // Storage can be blocked.
    return [];
  }
}

/** Remembers in this browser that the user found something with the text. */
export function rememberSearch(userId: string | undefined, text: string): void {
  try {
    const searches = addRecentSearch(readRecentSearches(userId), text);
    localStorage.setItem(storageKey(userId), JSON.stringify(searches));
  } catch {
    // Storage can be blocked or full; the search works without it.
  }
}

export function clearRecentSearches(userId: string | undefined): void {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // Then nothing was stored either.
  }
}
