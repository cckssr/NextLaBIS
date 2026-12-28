import { runInSession } from "@/lib/auth/getSession";
import { openAfsFile } from "@/lib/openbis/afsFiles";
import { openDatasetFile } from "@/lib/openbis/datasetFiles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getFileContentMock } from "./mockProvider";
import type { FileContent, FileId } from "./model";

/**
 * Open a file: from openBIS, or a mock text without a server. The browser asks
 * for it through `/api/files`, because the address of the file on openBIS
 * would contain the session token.
 *
 * @param file Owner and path of the file
 * @param signal Stops the transfer, e.g. when the browser cancels it
 */
export async function getFileContent(
  { ownerKind, ownerPermId, path }: FileId,
  signal: AbortSignal,
): Promise<FileContent> {
  if (!getOpenbisServer()) return getFileContentMock(path);
  const open = ownerKind === "DATASET" ? openDatasetFile : openAfsFile;
  return runInSession((session) => open(session, ownerPermId, path, signal));
}
