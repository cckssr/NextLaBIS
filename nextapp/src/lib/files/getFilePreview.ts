import { runInSession } from "@/lib/auth/getSession";
import { openAfsPreview } from "@/lib/openbis/afsFiles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { getPreviewSource } from "./filePreview";
import { getFileContent } from "./getFileContent";
import { getFilePreviewMock } from "./mockProvider";
import type { FileContent, FileId } from "./model";

export interface FilePreview {
  content: FileContent;
  /** Media type, always one of an image. */
  type: string;
}

/**
 * Open a file as an image: a small one that AFS makes, or the file itself.
 *
 * @param signal Stops the transfer
 * @throws OpenbisError `notFound` if the file cannot be shown
 */
export async function getFilePreview(
  file: FileId,
  signal: AbortSignal,
): Promise<FilePreview> {
  const source = getPreviewSource(file.path, file.ownerKind);
  if (!source) throw new OpenbisError("notFound", "The file has no preview");
  if (!getOpenbisServer()) return getFilePreviewMock();
  const { type } = source;
  return source.from === "FILE"
    ? { type, content: await getFileContent(file, signal) }
    : {
        type,
        content: await runInSession((session) =>
          openAfsPreview(session, file.ownerPermId, file.path, signal),
        ),
      };
}
