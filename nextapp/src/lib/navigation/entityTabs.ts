import { entityHref, parseEntityHref } from "@/lib/utils/entityHref";

/** An entity page that is open in the app, next to others. */
export interface EntityTab {
  /** Path of the page; there is one tab per page. */
  href: string;
  /** Stays when another page is opened. At most one tab does not. */
  pinned: boolean;
  /** The browser keeps unsaved changes, which come back with the page. */
  hasDraft: boolean;
}

const STORAGE_KEY = "nextlabis-tabs";

/** Where closing the last tab leads. */
export const NO_TAB_HREF = "/dashboard";

/** The one spelling of an entity path, or `null` for any other page. */
export function toTabHref(pathname: string): string | null {
  const page = parseEntityHref(pathname);
  return page && entityHref(page.kind, page.id);
}

/** Reads what was stored; anything unknown, e.g. of an older version, is left out. */
export function parseEntityTabs(json: string | null): EntityTab[] {
  let stored: unknown;
  try {
    stored = JSON.parse(json ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(stored)) return [];
  const tabs = new Map<string, EntityTab>();
  for (const entry of stored) {
    if (typeof entry !== "object" || entry === null) continue;
    const { href, pinned, hasDraft } = entry as Record<string, unknown>;
    const tabHref = typeof href === "string" ? toTabHref(href) : null;
    if (!tabHref) continue;
    tabs.set(tabHref, {
      href: tabHref,
      pinned: pinned === true,
      hasDraft: hasDraft === true,
    });
  }
  return [...tabs.values()];
}

/**
 * Shows a page in its tab. Without one, it takes the place of the tab that is
 * not pinned, or gets a new one at the end.
 */
export function openTab(tabs: EntityTab[], href: string | null): EntityTab[] {
  if (href === null || tabs.some((tab) => tab.href === href)) return tabs;
  const opened: EntityTab = { href, pinned: false, hasDraft: false };
  return tabs.some((tab) => !tab.pinned)
    ? tabs.map((tab) => (tab.pinned ? tab : opened))
    : [...tabs, opened];
}

export function pinTab(tabs: EntityTab[], href: string): EntityTab[] {
  return tabs.map((tab) => (tab.href === href ? { ...tab, pinned: true } : tab));
}

/** Pins the tab, too: unsaved changes must not disappear with it. */
export function setTabDraft(
  tabs: EntityTab[],
  href: string,
  hasDraft: boolean,
): EntityTab[] {
  const tab = tabs.find((other) => other.href === href);
  if (!tab || tab.hasDraft === hasDraft) return tabs;
  return tabs.map((other) =>
    other === tab
      ? { ...tab, hasDraft, pinned: tab.pinned || hasDraft }
      : other,
  );
}

/** Moves a tab to a position; one beyond the ends means the end. */
export function moveTab(
  tabs: EntityTab[],
  href: string,
  index: number,
): EntityTab[] {
  const from = tabs.findIndex((tab) => tab.href === href);
  const to = Math.min(Math.max(index, 0), tabs.length - 1);
  if (from === -1 || from === to) return tabs;
  return tabs.toSpliced(from, 1).toSpliced(to, 0, tabs[from]);
}

/**
 * The tab next to the current page; after the last one comes the first.
 * `null` if there is no other.
 */
export function neighbourHref(
  tabs: EntityTab[],
  activeHref: string | null,
  step: 1 | -1,
): string | null {
  const active = tabs.findIndex((tab) => tab.href === activeHref);
  const start = active === -1 && step === -1 ? 0 : active;
  const next = tabs.at((start + step) % tabs.length);
  return next && next.href !== activeHref ? next.href : null;
}

/** The page to show after closing the tab: the next one, or the one before. */
export function hrefAfterClosing(tabs: EntityTab[], href: string): string {
  const index = tabs.findIndex((tab) => tab.href === href);
  return (tabs[index + 1] ?? tabs[index - 1])?.href ?? NO_TAB_HREF;
}

export function closeTab(tabs: EntityTab[], href: string): EntityTab[] {
  return tabs.filter((tab) => tab.href !== href);
}

/** Puts a closed tab back in its place. */
export function restoreTab(
  tabs: EntityTab[],
  tab: EntityTab,
  index: number,
): EntityTab[] {
  return closeTab(tabs, tab.href).toSpliced(index, 0, { ...tab, pinned: true });
}

/** Puts all closed tabs back, before those opened since. */
export function restoreTabs(
  tabs: EntityTab[],
  closed: EntityTab[],
): EntityTab[] {
  const hrefs = new Set(closed.map((tab) => tab.href));
  return [
    ...closed.map((tab) => ({ ...tab, pinned: true })),
    ...tabs.filter((tab) => !hrefs.has(tab.href)),
  ];
}

/**
 * The tabs of this browser tab: another one has its own. Storage can be
 * blocked; there are no tabs then.
 */
export function readEntityTabs(): EntityTab[] {
  try {
    return parseEntityTabs(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeEntityTabs(tabs: EntityTab[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tabs));
  } catch {
    // Not remembered.
  }
}
