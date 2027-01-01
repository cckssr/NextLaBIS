import { datasetFiles } from "@/lib/mocks/mockDatasets";
import { uploadedFiles, uploads } from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockFiles,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { EntityFiles, FileContent, FileOwner } from "./model";
import type { FilePart, UploadedFile, UploadOwner } from "./uploadParams";

/** Files of an object, collection, or dataset from the mock data. */
export function getEntityFilesMock(owner: FileOwner): EntityFiles {
  if (owner.kind !== "DATASET") return { files: getMockFiles(owner.permId) };
  return {
    files:
      owner.datasetKind === "PHYSICAL"
        ? [...datasetFiles, ...uploadedFiles].filter(
            (file) => file.ownerPermId === owner.permId && !file.directory,
          )
        : null,
  };
}

/** Mock files have only a name and a size, so every one has the same text. */
export const getFileContentMock = (path: string): FileContent =>
  new Blob([`Mock data instead of ${path}\n`]).stream();

/** Notes that a part has arrived, and forgets the part itself. */
export function saveUploadPartMock(
  uploadId: string,
  { path, offset }: FilePart,
  data: Uint8Array,
): void {
  const files = uploads.get(uploadId) ?? new Map<string, number>();
  files.set(path, offset + data.length);
  uploads.set(uploadId, files);
}

/** Lists a file among those of its owner. */
export function addUploadedFile(
  ownerPermId: string,
  path: string,
  size: number,
): void {
  uploadedFiles.push({
    ownerPermId: ownerPermId as OpenbisPermId,
    path: `/${path}`,
    name: path.split("/").at(-1) ?? path,
    directory: false,
    size,
    lastModified: new Date(),
  });
}

/** See `finishEntityUpload`. */
export function finishEntityUploadMock(
  { kind, permId }: UploadOwner,
  uploadId: string,
  { path, size }: UploadedFile,
): void {
  const owners = kind === "OBJECT" ? getMockObjects() : getMockCollections();
  const owner = owners.find((entity) => entity.permId === permId);
  if (!owner || owner.frozenForFiles)
    throw new OpenbisError("permission", "The files are frozen");
  const files = getMockFiles(permId);
  const isThere = files?.some((file) => file.path === `/${path}`);
  if (!uploads.has(uploadId)) {
    if (isThere) return;
    throw new OpenbisError("notFound", "There is no such upload");
  }
  if (isThere) throw new OpenbisError("conflict", "There is such a file");
  uploads.delete(uploadId);
  addUploadedFile(permId, path, size);
}

export const discardUploadMock = (uploadId: string) => {
  uploads.delete(uploadId);
};
