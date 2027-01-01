import { runInSession } from "@/lib/auth/getSession";
import {
  createAfsFolder,
  moveAfsEntry,
  trashAfsEntry,
} from "@/lib/openbis/changeAfsFiles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { FileChange, FileChangeResult } from "./fileChanges";
import { changeFilesMock } from "./mockProvider";
import type { UploadOwner } from "./uploadParams";

/**
 * Change a file or folder of an object or a collection.
 *
 * @throws OpenbisError `conflict` if something has the new path already
 */
export async function changeFiles(
  owner: UploadOwner,
  change: FileChange,
): Promise<FileChangeResult> {
  if (!getOpenbisServer()) return changeFilesMock(owner, change);
  return runInSession(async (session) => {
    const { type, path } = change;
    switch (type) {
      case "createFolder":
        await createAfsFolder(session, owner.permId, path);
        return { ok: true };
      case "trash":
        return {
          ok: true,
          trashPath: await trashAfsEntry(session, owner.permId, path),
        };
      default:
        await moveAfsEntry(session, owner.permId, path, change.to);
        return { ok: true };
    }
  });
}
