/** Folder in which the ELN puts several files of one dataset. */
const FOLDER = "DEFAULT";

/**
 * The folder the files of a new dataset go into, with a slash at the end. The
 * data store takes exactly one file or folder, so several need one around them.
 *
 * @param paths Paths as the user chose them
 */
export function datasetFolder(paths: readonly string[]): string {
  const first = paths.at(0);
  const isOne =
    paths.length === 1 ||
    (first?.includes("/") === true &&
      paths.every((path) => path.startsWith(first.replace(/\/.*$/s, "/"))));
  return isOne ? "" : `${FOLDER}/`;
}
