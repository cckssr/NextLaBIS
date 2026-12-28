import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";

import { parseEntityHref } from "@/lib/utils/entityHref";

/** What a page tells the tabs of the app, and asks them. */
export interface EntityTabsContextValue {
  /** Whether the user left this page with unsaved changes, in its tab. */
  hasDraft: (pathname: string) => boolean;
  /** The browser keeps unsaved changes of this page, or no longer. */
  reportDraft: (pathname: string, hasDraft: boolean) => void;
  /** Closes the tab of a page, because its entity is gone. */
  close: (pathname: string) => void;
}

/** `null` without tabs, e.g. in stories of a single page. */
export const EntityTabsContext = createContext<EntityTabsContextValue | null>(
  null,
);

/**
 * The tab of the page that calls this. `null` without tabs, and for a page
 * that gets none, e.g. to create an entity: nothing brings its changes back.
 */
export function useEntityTab() {
  const tabs = useContext(EntityTabsContext);
  // Its own path: the page can still be mounted when the next one opens.
  const currentPathname = usePathname();
  const [pathname] = useState(currentPathname);
  const report = tabs?.reportDraft;
  const reportDraft = useCallback(
    (hasDraft: boolean) => report?.(pathname, hasDraft),
    [report, pathname],
  );
  if (!tabs || !parseEntityHref(pathname)) return null;
  return {
    hasDraft: tabs.hasDraft(pathname),
    reportDraft,
    close: () => tabs.close(pathname),
  };
}
