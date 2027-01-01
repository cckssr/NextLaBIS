import { requestCreation, SESSION_ENDED } from "@/lib/entities/entityRequests";
import type { EntityCreationResult } from "@/lib/entities/newEntity";
import {
  uploadDatasetFiles,
  UploadError,
  type UploadOptions,
} from "@/lib/files/uploadFiles";
import type { UploadItem } from "@/lib/files/uploadItems";
import { datasetPartHref } from "@/lib/files/uploadParams";
import { datasetFolder } from "./datasetPaths";
import type { DatasetCreation, DatasetUploadStart } from "./model";

/** Uploads files and creates a dataset of them. */
export type CreateDataset = (
  creation: DatasetCreation,
  items: readonly UploadItem[],
  options: UploadOptions,
) => Promise<EntityCreationResult>;

async function requestStart(
  creation: DatasetCreation,
): Promise<DatasetUploadStart> {
  const response = await fetch("/api/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(creation),
  });
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
}

/**
 * Asks the server whether openBIS accepts the dataset, uploads the files, and
 * creates it.
 *
 * @throws If the server did not answer; nothing was created then
 */
export const requestDataset: CreateDataset = async (
  creation,
  items,
  options,
) => {
  const start = await requestStart(creation);
  if (!start.ok) return start;
  const { uploadId } = start;
  const folder = datasetFolder(items.map(({ path }) => path));
  try {
    await uploadDatasetFiles(
      items,
      (part) =>
        datasetPartHref(uploadId, { ...part, path: folder + part.path }),
      options,
    );
  } catch (error) {
    if (!(error instanceof UploadError)) throw error;
    return { ok: false, formError: error.message };
  }
  return requestCreation({ kind: "DATASET", data: { ...creation, uploadId } });
};
