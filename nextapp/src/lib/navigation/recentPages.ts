import {
  entityHref,
  parseEntityHref,
  type EntityPageId,
} from "@/lib/utils/entityHref";

const STORAGE_KEY = "nextlabis-recent-pages";
/** More than are shown, because some may not exist any more. */
const MAX_STORED = 12;

/** Hrefs, the last opened first. Anything else that was stored is left out. */
export function parseRecentPages(json: string | null): EntityPageId[] {
  try {
    const stored: unknown = JSON.parse(json ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored
      .map((href) => (typeof href === "string" ? parseEntityHref(href) : null))
      .filter((page) => page !== null);
  } catch {
    return [];
  }
}

const isSame = (a: EntityPageId, b: EntityPageId) =>
  a.kind === b.kind && a.id === b.id;

/** Puts the page first; it is in the list only once. */
export function addRecentPage(
  pages: readonly EntityPageId[],
  page: EntityPageId,
): EntityPageId[] {
  return [page, ...pages.filter((other) => !isSame(other, page))].slice(
    0,
    MAX_STORED,
  );
}

/**
 * Remembers in this browser that a page was opened.
 *
 * @param page `null` for a page without an entity, which is not remembered
 * @returns The pages opened before, the last one first
 */
export function rememberPage(page: EntityPageId | null): EntityPageId[] {
  try {
    const pages = parseRecentPages(localStorage.getItem(STORAGE_KEY));
    if (!page) return pages;
    const hrefs = addRecentPage(pages, page).map(({ kind, id }) =>
      entityHref(kind, id),
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hrefs));
    return pages.filter((other) => !isSame(other, page));
  } catch {
    // Storage can be blocked or full.
    return [];
  }
}
