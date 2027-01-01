import { runInSession } from "@/lib/auth/getSession";
import { checkDataset } from "@/lib/openbis/createDataset";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { DatasetCreation, DatasetUploadStart } from "./model";
import { startDatasetUploadMock } from "./newDatasetProvider";

/**
 * Check a new dataset before the user uploads its files, which can take long.
 * Without an openBIS server, the mock data decides.
 *
 * @returns The id for the upload, or what the user has to change
 * @throws OpenbisError `session` or `server`
 */
export async function startDatasetUpload(
  creation: DatasetCreation,
): Promise<DatasetUploadStart> {
  if (!getOpenbisServer()) return startDatasetUploadMock(creation);
  const failure = await runInSession((session) =>
    checkDataset(session, creation),
  );
  return failure ?? { ok: true, uploadId: crypto.randomUUID() };
}
