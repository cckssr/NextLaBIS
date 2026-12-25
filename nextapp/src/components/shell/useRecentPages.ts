import { useEffect, useState } from "react";

import type {
  LoadNavigationEntities,
  NavigationNode,
} from "@/lib/navigation/model";
import { rememberPage } from "@/lib/navigation/recentPages";
import { parseEntityHref, type EntityPageId } from "@/lib/utils/entityHref";

const NO_PAGES: EntityPageId[] = [];

/** Remembers every entity page, and returns those opened before this one. */
export function useRecentPages(pathname: string): EntityPageId[] {
  const [pages, setPages] = useState(NO_PAGES);
  // Not while rendering: only the browser knows them.
  useEffect(() => {
    setPages(rememberPage(parseEntityHref(pathname)));
  }, [pathname]);
  return pages;
}

/**
 * The entities of the pages; `undefined` until they are loaded for the first
 * time. Keeps the last ones while loading, and if loading fails.
 */
export function useNavigationEntities(
  pages: EntityPageId[],
  load: LoadNavigationEntities,
): NavigationNode[] | undefined {
  const [nodes, setNodes] = useState<NavigationNode[]>();
  useEffect(() => {
    if (pages.length === 0) return;
    let isLatest = true;
    load(pages).then(
      (loaded) => {
        if (isLatest) setNodes(loaded);
      },
      // The tree works without them.
      () => {
        if (isLatest) setNodes((last) => last ?? []);
      },
    );
    return () => {
      isLatest = false;
    };
  }, [pages, load]);
  return pages.length === 0 ? [] : nodes;
}
