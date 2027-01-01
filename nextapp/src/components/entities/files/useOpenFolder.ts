import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type MouseEvent,
} from "react";

import { closestFolder, findFolders, TOP_FOLDER } from "@/lib/files/fileTree";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";

// The list of files and the buttons next to its heading are in different parts
// of the page, and both need the open folder.

/** On the page with all files, the address says which folder is open. */
export interface FolderInAddress {
  folder: string;
  setFolder: (folder: string) => void;
  hrefOf: (folder: string) => string;
}
export const FolderInAddressContext = createContext<FolderInAddress | null>(
  null,
);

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
  const inAddress = useContext(FolderInAddressContext);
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
  return inAddress
    ? ([inAddress.folder, inAddress.setFolder] as const)
    : ([folder, setFolder] as const);
}

/** Props of a link that changes the page itself, but opens in a new tab, too. */
export const inPageLink = (href: string, open: () => void) => ({
  component: "a" as const,
  href,
  onClick: (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    open();
  },
});

/** Props of what opens a folder: a link if it has an address, or a button. */
export function useFolderLink(openFolder: (folder: string) => void) {
  const inAddress = useContext(FolderInAddressContext);
  return (folder: string) =>
    inAddress
      ? inPageLink(inAddress.hrefOf(folder), () => openFolder(folder))
      : {
          component: "button" as const,
          type: "button" as const,
          onClick: () => openFolder(folder),
        };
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
