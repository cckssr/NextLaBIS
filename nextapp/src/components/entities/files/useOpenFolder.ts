import { useCallback, useMemo, useSyncExternalStore } from "react";

import { closestFolder, findFolders, TOP_FOLDER } from "@/lib/files/fileTree";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";

// The list of files and the buttons next to its heading are in different parts
// of the page, and both need the open folder.

/** The open folder, by the permId of its owner. */
const openFolders = new Map<string, string>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Forgets the open folders, so that stories do not depend on each other. */
export const resetOpenFolders = () => openFolders.clear();

/**
 * The folder of an entity that is open, until the page is loaded again;
 * `undefined` until the user opens one.
 */
export function useOpenFolder(ownerPermId: string) {
  const folder = useSyncExternalStore(
    subscribe,
    () => openFolders.get(ownerPermId),
    () => undefined,
  );
  const setFolder = useCallback(
    (next: string) => {
      openFolders.set(ownerPermId, next);
      listeners.forEach((listener) => listener());
    },
    [ownerPermId],
  );
  return [folder, setFolder] as const;
}

/** Where new files and folders go: into the open folder, if it is still there. */
export function useTargetFolder(
  ownerPermId: string,
  files: readonly Pick<OpenbisFile, "path">[],
  namedFolders?: readonly string[],
) {
  const [chosen, setFolder] = useOpenFolder(ownerPermId);
  const folders = useMemo(
    () => findFolders(files, namedFolders),
    [files, namedFolders],
  );
  const folder = closestFolder(chosen ?? TOP_FOLDER, folders);
  return { folder, folders, setFolder };
}
