import { useCallback, useSyncExternalStore } from "react";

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
