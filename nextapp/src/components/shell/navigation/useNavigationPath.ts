import { useEffect, useState } from "react";

import { onNavigationChange } from "@/lib/navigation/navigationChange";
import type {
  LoadNavigationPath,
  NavigationNode,
} from "@/lib/navigation/model";
import { parseEntityHref } from "@/lib/utils/entityHref";

interface CurrentPath {
  path: NavigationNode[];
  /** The page is a dataset, which the tree does not show; the path ends at its owner. */
  isOwner: boolean;
}

const NOWHERE: CurrentPath = { path: [], isOwner: false };

/** Where the current page is in the tree. Keeps the last place while loading. */
export function useNavigationPath(
  pathname: string,
  loadPath: LoadNavigationPath,
): CurrentPath {
  const [current, setCurrent] = useState(NOWHERE);
  // Raised when entities have changed, e.g. this one was moved.
  const [changes, setChanges] = useState(0);
  useEffect(() => onNavigationChange(() => setChanges((n) => n + 1)), []);

  useEffect(() => {
    const entity = parseEntityHref(pathname);
    let isLatest = true;
    const show = (path: NavigationNode[]) => {
      if (!isLatest) return;
      setCurrent(
        path.length > 0
          ? { path, isOwner: entity?.kind === "DATASET" }
          : NOWHERE,
      );
    };
    // Without the path the tree still works, only the mark is missing.
    (entity ? loadPath(entity.kind, entity.id) : Promise.resolve([])).then(
      show,
      () => show([]),
    );
    return () => {
      isLatest = false;
    };
  }, [pathname, loadPath, changes]);

  return current;
}
