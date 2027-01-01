import { isPossibleMove, TRASH_FOLDER } from "@/lib/files/fileChanges";
import { nameOf, parentFolder } from "@/lib/files/fileTree";
import { callAfs, fetchAfsFolder } from "./afsFiles";
import { OpenbisError } from "./OpenbisError";
import type { OpenbisSession } from "./rpc";

/** AFS confirms some changes that it did not make, so they are checked. */
async function exists(
  session: OpenbisSession,
  owner: string,
  path: string,
): Promise<boolean> {
  const folder = await fetchAfsFolder(
    session,
    owner,
    parentFolder(path) || "/",
  );
  return folder.some((entry) => entry.path === path);
}

const change = (
  session: OpenbisSession,
  method: "POST" | "DELETE",
  body: Record<string, string>,
) => callAfs(session, "api", {}, undefined, { method, body });

/**
 * Moves or renames a file or folder within its owner. Folders of the new path
 * that are missing are created.
 *
 * @throws OpenbisError `conflict` if something is there already
 */
export async function moveAfsEntry(
  session: OpenbisSession,
  owner: string,
  path: string,
  to: string,
): Promise<void> {
  if (!isPossibleMove(path, to))
    throw new OpenbisError(
      "validation",
      "A folder cannot be moved into itself",
    );
  await change(session, "POST", {
    method: "move",
    sourceOwner: owner,
    source: path,
    targetOwner: owner,
    target: to,
  });
  if (!(await exists(session, owner, to)))
    throw new OpenbisError("conflict", "AFS did not move the file");
}

/** @throws OpenbisError `conflict` if something is there already */
export async function createAfsFolder(
  session: OpenbisSession,
  owner: string,
  path: string,
): Promise<void> {
  await change(session, "POST", {
    method: "create",
    owner,
    source: path,
    directory: "true",
  });
  if (!(await exists(session, owner, path)))
    throw new OpenbisError("conflict", "AFS did not create the folder");
}

/** In the form that AFS uses itself; names have a limit of about 215 bytes. */
const uniquePath = (path: string) =>
  `/${nameOf(path).slice(0, 50)}#${new Date().toISOString().replace(/\D/g, "_").slice(0, 23)}`;

/**
 * Whether AFS can move this path to the trash as it is. It would put the files
 * of two folders with the same path together, so that bringing one back also
 * brings back files of the other. If a file in the trash has the name of a
 * folder of the path, it does nothing, and locks the file.
 */
async function isFreeInTrash(
  session: OpenbisSession,
  owner: string,
  path: string,
): Promise<boolean> {
  let folder = TRASH_FOLDER;
  for (const name of path.split("/").slice(1)) {
    const entries = await fetchAfsFolder(session, owner, folder);
    folder += `/${name}`;
    const entry = entries.find((other) => other.path === folder);
    if (!entry) return true;
    if (!entry.directory) return false;
  }
  return false;
}

/**
 * Moves a file or folder to the trash. Returns its path there, with which
 * `moveAfsEntry` brings it back.
 */
export async function trashAfsEntry(
  session: OpenbisSession,
  owner: string,
  path: string,
): Promise<string> {
  const isFree = await isFreeInTrash(session, owner, path);
  const source = isFree ? path : uniquePath(path);
  if (!isFree) await moveAfsEntry(session, owner, path, source);
  try {
    await change(session, "DELETE", {
      method: "delete",
      owner,
      source,
      trash: "true",
    });
    if (await exists(session, owner, TRASH_FOLDER + source))
      return TRASH_FOLDER + source;
    throw new OpenbisError("server", "AFS did not move the file to the trash");
  } catch (error) {
    if (!isFree)
      await moveAfsEntry(session, owner, source, path).catch(() => {});
    throw error;
  }
}
