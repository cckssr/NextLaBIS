import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { EntityTabsContextValue } from "@/components/shared/EntityEdit/entityTabsContext";
import {
  closeTab,
  moveTab,
  openTab,
  pinTab,
  readEntityTabs,
  restoreTab,
  restoreTabs,
  setTabDraft,
  toTabHref,
  writeEntityTabs,
  type EntityTab,
} from "@/lib/navigation/entityTabs";
import type {
  LoadNavigationEntities,
  NavigationNode,
} from "@/lib/navigation/model";
import { writeHasTabs } from "@/lib/navigation/navigationState";
import { entityHref, parseEntityHref } from "@/lib/utils/entityHref";
import { trackScroll } from "./trackScroll";

/** Entities by path; `null` if one is unknown or could not be loaded. */
export type EntityTabNodes = Record<string, NavigationNode | null>;

/** Loads the entity of each tab once. */
function useTabNodes(
  tabs: EntityTab[],
  load: LoadNavigationEntities,
): EntityTabNodes {
  const [nodes, setNodes] = useState<EntityTabNodes>({});
  const requested = useRef(new Set<string>());
  useEffect(() => {
    const hrefs = tabs
      .map((tab) => tab.href)
      .filter((href) => !requested.current.has(href));
    if (hrefs.length === 0) return;
    for (const href of hrefs) requested.current.add(href);
    const add = (loaded: NavigationNode[]) => {
      const byHref = new Map(
        loaded.map((node) => [entityHref(node.kind, node.permId), node]),
      );
      setNodes((current) => ({
        ...current,
        ...Object.fromEntries(
          hrefs.map((href) => [href, byHref.get(href) ?? null]),
        ),
      }));
    };
    load(hrefs.map(parseEntityHref).filter((page) => page !== null)).then(
      add,
      // The tabs work without names.
      () => add([]),
    );
  }, [tabs, load]);
  return nodes;
}

/**
 * Remembers how far each page is scrolled. A page that is announced is shown
 * where the user left it; `target` is its path until then.
 */
function useAnnouncedTab(pathname: string) {
  const positions = useRef(new Map<string, number>());
  const announced = useRef<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  useLayoutEffect(() => {
    const href = toTabHref(pathname);
    const start =
      href !== null && href === announced.current
        ? (positions.current.get(href) ?? 0)
        : null;
    announced.current = null;
    setTarget(null);
    if (href === null) return;
    return trackScroll(start, (top) => void positions.current.set(href, top));
  }, [pathname]);
  const announce = useCallback(
    (href: string) => {
      announced.current = href;
      // Nothing would reset it if the page is already open.
      setTarget(href === pathname ? null : href);
    },
    [pathname],
  );
  return { announce, target };
}

/**
 * The entity pages that are open in the app. Every page that is opened gets a
 * tab (`openTab`); this browser tab remembers them until it is closed.
 */
export function useEntityTabs(pathname: string, load: LoadNavigationEntities) {
  const activeHref = toTabHref(pathname);
  const { announce, target } = useAnnouncedTab(pathname);
  // `null` until the browser has said which tabs it remembers.
  const [stored, setStored] = useState<EntityTab[] | null>(null);
  // Before painting, so that the tab does not appear after its page.
  useLayoutEffect(() => {
    setStored((tabs) => openTab(tabs ?? readEntityTabs(), activeHref));
  }, [activeHref]);
  useEffect(() => {
    if (!stored) return;
    writeEntityTabs(stored);
    writeHasTabs(stored.length > 0);
  }, [stored]);

  const tabs = useMemo(
    () => stored ?? openTab([], activeHref),
    [stored, activeHref],
  );
  const update = useCallback(
    (change: (tabs: EntityTab[]) => EntityTab[]) =>
      setStored((current) => current && change(current)),
    [],
  );

  const context = useMemo<EntityTabsContextValue>(
    () => ({
      hasDraft: (path) =>
        tabs.some((tab) => tab.hasDraft && tab.href === toTabHref(path)),
      reportDraft: (path, hasDraft) => {
        const href = toTabHref(path);
        if (href) update((current) => setTabDraft(current, href, hasDraft));
      },
      close: (path) => {
        const href = toTabHref(path);
        if (href) update((current) => closeTab(current, href));
      },
    }),
    [tabs, update],
  );

  return {
    tabs,
    nodes: useTabNodes(tabs, load),
    /**
     * Already the next tab while its page loads: the click shows at once, and
     * closing several tabs in a row leads past those that are gone.
     */
    activeHref: target === null ? activeHref : toTabHref(target),
    /** Whether `tabs` includes those of before the page was loaded. */
    isLoaded: stored !== null,
    /** For the pages, see `useEntityTab`. */
    context,
    /** Call it before the link of a tab opens its page. */
    announce,
    pin: (href: string) => update((current) => pinTab(current, href)),
    move: (href: string, index: number) =>
      update((current) => moveTab(current, href, index)),
    close: (href: string) => update((current) => closeTab(current, href)),
    restore: (tab: EntityTab, index: number) =>
      update((current) => restoreTab(current, tab, index)),
    closeAll: () => update(() => []),
    restoreAll: (closed: EntityTab[]) =>
      update((current) => restoreTabs(current, closed)),
  };
}
