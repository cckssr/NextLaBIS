/**
 * The folders of an entity, from the paths of its files. A path starts with a
 * slash, and the top level is the empty text.
 */
import type { OpenbisFile } from "@/lib/model/OpenBISModel";

export const TOP_FOLDER = "";

/** Folder that a file or a folder is in. */
export const parentFolder = (path: string) =>
  path.slice(0, path.lastIndexOf("/"));

export const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** Whether something is in a folder, at any depth; not the folder itself. */
export const isWithin = (path: string, folder: string) =>
  path.startsWith(`${folder}/`);

/** A folder itself and all it is in, without the top level: `/a`, `/a/b`. */
export const pathOfFolders = (folder: string): string[] =>
  folder
    .split("/")
    .slice(1)
    .map((_, index, names) => `/${names.slice(0, index + 1).join("/")}`);

/** AFS keeps its trash and its snapshots among the files. */
export const isInternalPath = (path: string) => /^\/\.afs\./.test(path);

/**
 * All folders, each after the one it is in, without the top level.
 *
 * @param folders Those the server names; empty ones are in no path of a file
 */
export function findFolders(
  files: readonly Pick<OpenbisFile, "path">[],
  folders: readonly string[] = [],
): string[] {
  const all = [...files.map(({ path }) => parentFolder(path)), ...folders];
  return [...new Set(all.flatMap(pathOfFolders))].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
}

/** The folder, or the closest one above it that still exists. */
export function closestFolder(
  folder: string,
  folders: readonly string[],
): string {
  const existing = new Set(folders);
  return (
    pathOfFolders(folder).findLast((path) => existing.has(path)) ?? TOP_FOLDER
  );
}

/**
 * The first folder with a file or with more than one folder, so that nobody
 * has to open folders like `original/DEFAULT` one by one.
 */
export function firstFolderWithChoice(
  files: readonly Pick<OpenbisFile, "path">[],
): string {
  const folders = findFolders(files);
  let current = TOP_FOLDER;
  for (;;) {
    const inside = folders.filter((path) => parentFolder(path) === current);
    const hasFiles = files.some(({ path }) => parentFolder(path) === current);
    if (hasFiles || inside.length !== 1) return current;
    current = inside[0];
  }
}
