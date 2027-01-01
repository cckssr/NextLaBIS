/** The files a user has chosen to upload, before anything is sent. */
import { formatCount } from "@/lib/utils/pluralize";

export interface UploadItem {
  /** Path it will have, without a slash at the start. */
  path: string;
  file: File;
}

/** Datasets and the files of objects and collections have different servers. */
export type UploadTarget = "DATASET" | "ENTITY";

/** Where the browser says a file was: in a dropped or a chosen folder. */
type FileWithPath = File & { relativePath?: string };

/**
 * The chosen files with their paths. macOS writes accents as characters of
 * their own, which AFS refuses.
 */
export const toUploadItems = (files: readonly File[]): UploadItem[] =>
  files.map((file: FileWithPath) => ({
    path: (file.relativePath || file.webkitRelativePath || file.name)
      .replace(/^(\.?\/)+/, "")
      .normalize("NFC"),
    file,
  }));

/** Adds files; one with the same path replaces the earlier one. */
export function addUploadItems(
  items: readonly UploadItem[],
  added: readonly UploadItem[],
): UploadItem[] {
  const byPath = new Map(
    [...items, ...added].map((item) => [item.path, item] as const),
  );
  return [...byPath.values()];
}

/** What names can contain: AFS 7.1 has this list, the data store only loses `\`. */
const REFUSED_CHARACTERS: Record<UploadTarget, RegExp> = {
  DATASET: /[\p{Cc}\\]/gu,
  ENTITY: /[^0-9\p{L} $!#%'()+,\-.;=@[\]^_{}~]/gu,
};

/** AFS refuses longer ones, and most disks as well. */
const MAX_NAME_BYTES = 215;

/** Why openBIS refuses a name, or `null`. */
export function findNameError(
  name: string,
  target: UploadTarget,
): string | null {
  const refused = [...new Set(name.match(REFUSED_CHARACTERS[target]))];
  if (refused.length > 0) {
    const shown = refused.filter((character) => /\P{C}/u.test(character));
    return shown.length > 0
      ? `openBIS does not accept ${shown.join(" ")} in the name`
      : "openBIS does not accept a control character in the name";
  }
  if (new TextEncoder().encode(name).length > MAX_NAME_BYTES)
    return "The name is too long for openBIS";
  if (target === "ENTITY" && name.startsWith(".afs."))
    return "openBIS uses names with .afs. at the start itself";
  if (target === "ENTITY" && /^ | $|\.$/.test(name))
    return "openBIS does not accept a space at the start or end of the name, or a dot at the end";
  return null;
}

/** All folders a path is in, e.g. `a` and `a/b` for `a/b/c.txt`. */
const foldersOf = (path: string) =>
  path
    .split("/")
    .slice(0, -1)
    .map((_, index, names) => names.slice(0, index + 1).join("/"));

/**
 * Why files cannot be uploaded, by path: openBIS would refuse them only after
 * they have arrived.
 *
 * @param existing Paths of the files that are there already
 * @param existingFolders Paths of the folders, which can be empty
 */
export function findUploadErrors(
  items: readonly UploadItem[],
  target: UploadTarget,
  existing: readonly string[] = [],
  existingFolders: readonly string[] = [],
): Map<string, string> {
  const taken = new Set(existing);
  const files = new Set([...existing, ...items.map(({ path }) => path)]);
  const folders = new Set([
    ...existingFolders,
    ...[...files].flatMap(foldersOf),
  ]);
  const errors = new Map<string, string>();
  for (const { path } of items) {
    const error =
      path
        .split("/")
        .map((name) => findNameError(name, target))
        .find((text) => text !== null) ??
      (taken.has(path)
        ? "There is a file with this name already"
        : folders.has(path)
          ? "There is a folder with this name already"
          : foldersOf(path).some((folder) => files.has(folder))
            ? "There is a file with the name of this folder already"
            : null);
    if (error) errors.set(path, error);
  }
  return errors;
}

/** Size of all files together. */
export const totalSize = (items: readonly UploadItem[]) =>
  items.reduce((sum, { file }) => sum + file.size, 0);

/** What keeps the upload from starting, or `null`. */
export function summarizeUploadErrors(
  errors: ReadonlyMap<string, string>,
): string | null {
  return errors.size > 0
    ? `${formatCount(errors.size, "file")} cannot be uploaded. Remove or rename ${errors.size === 1 ? "it" : "them"}.`
    : null;
}
