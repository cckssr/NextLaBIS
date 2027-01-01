/** Changes to several files and folders of an entity at once. */
import { formatCount } from "@/lib/utils/pluralize";
import {
  isPossibleMove,
  type FileChange,
  type FileChangeResult,
} from "./fileChanges";
import { nameOf, parentFolder, pathOfFolders, TOP_FOLDER } from "./fileTree";

/** Leaves out what is in a folder of the list anyway. */
export function withoutNested(paths: readonly string[]): string[] {
  const all = new Set(paths);
  return paths.filter(
    (path) => !pathOfFolders(parentFolder(path)).some((name) => all.has(name)),
  );
}

/** Folders into which all of them can go, and where at least one is not yet. */
export const findMoveTargets = (
  paths: readonly string[],
  folders: readonly string[],
): string[] =>
  [TOP_FOLDER, ...folders].filter(
    (folder) =>
      paths.some((path) => parentFolder(path) !== folder) &&
      paths.every(
        (path) =>
          folder !== path &&
          (parentFolder(path) === folder ||
            isPossibleMove(path, `${folder}/${nameOf(path)}`)),
      ),
  );

/**
 * The moves into a folder, without what is there already. Names that are taken
 * are found before anything has moved.
 *
 * @param existing Paths of all files and folders of the entity
 */
export function planMoves(
  paths: readonly string[],
  folder: string,
  existing: readonly string[],
): { ok: true; moves: FileChange[] } | { ok: false; error: string } {
  const moving = paths.filter((path) => parentFolder(path) !== folder);
  const taken = new Set(existing);
  for (const path of moving) {
    const to = `${folder}/${nameOf(path)}`;
    if (taken.has(to))
      return {
        ok: false,
        error: `There would be two with the name ${nameOf(path)} in this folder`,
      };
    taken.add(to);
  }
  return {
    ok: true,
    moves: moving.map((path) => ({
      type: "move",
      path,
      to: `${folder}/${nameOf(path)}`,
    })),
  };
}

export interface FileChangesResult {
  /** What was done, in this order, with the answers. */
  done: { change: FileChange; trashPath?: string }[];
  /** Why it stopped before the end. */
  error?: string;
}

/**
 * One change after the other, until openBIS refuses one.
 *
 * @param onProgress Is called with the number of changes that are done
 */
export async function runFileChanges(
  changes: readonly FileChange[],
  apply: (change: FileChange) => Promise<FileChangeResult>,
  onProgress?: (done: number) => void,
): Promise<FileChangesResult> {
  const done: FileChangesResult["done"] = [];
  for (const change of changes) {
    const result = await apply(change);
    if (!result.ok) return { done, error: result.error };
    done.push({ change, trashPath: result.trashPath });
    onProgress?.(done.length);
  }
  return { done };
}

/** The name of one file or folder, or how many there are. */
export const describePaths = (paths: readonly string[]) =>
  paths.length === 1 ? nameOf(paths[0]) : formatCount(paths.length, "item");
