import { runInSession } from "@/lib/auth/getSession";
import { uploadDatasetPart } from "@/lib/openbis/createDataset";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import {
  discardAfsUpload,
  finishAfsUpload,
  writeAfsPart,
} from "@/lib/openbis/uploadAfsFile";
import {
  discardUploadMock,
  finishEntityUploadMock,
  saveUploadPartMock,
} from "./mockProvider";
import { runForUpload, stopUpload } from "./runningUploads";
import type { FilePart, UploadedFile, UploadOwner } from "./uploadParams";

// The browser sends files in parts to NextLaBIS, which passes each on to
// openBIS at once. Without an openBIS server, only names and sizes are kept,
// until the server restarts.

type PartData = Uint8Array<ArrayBuffer>;

/** Pass on a part of a file for a new dataset. */
export async function saveDatasetPart(
  uploadId: string,
  part: FilePart,
  data: PartData,
): Promise<void> {
  if (!getOpenbisServer()) return saveUploadPartMock(uploadId, part, data);
  await runInSession((session) =>
    uploadDatasetPart(session, uploadId, part, data),
  );
}

/** Pass on a part of a file for an object or a collection. */
export async function saveEntityPart(
  { permId }: UploadOwner,
  uploadId: string,
  part: FilePart,
  data: PartData,
): Promise<void> {
  if (!getOpenbisServer()) return saveUploadPartMock(uploadId, part, data);
  await runForUpload(uploadId, () =>
    runInSession((session) =>
      writeAfsPart(session, permId, uploadId, part.offset, data),
    ),
  );
}

/**
 * Give a file its name, after all its parts have arrived.
 *
 * @throws OpenbisError `conflict` if there is such a file already
 */
export async function finishEntityUpload(
  owner: UploadOwner,
  uploadId: string,
  file: UploadedFile,
): Promise<void> {
  if (!getOpenbisServer()) return finishEntityUploadMock(owner, uploadId, file);
  await runForUpload(uploadId, () =>
    runInSession((session) =>
      finishAfsUpload(session, owner.permId, uploadId, file),
    ),
  );
}

/**
 * Remove what has arrived of a file that will not be finished, also the part
 * that is still on its way.
 */
export async function discardEntityUpload(
  { permId }: UploadOwner,
  uploadId: string,
): Promise<void> {
  if (!getOpenbisServer()) return discardUploadMock(uploadId);
  await stopUpload(uploadId);
  await runInSession((session) => discardAfsUpload(session, permId, uploadId));
}
