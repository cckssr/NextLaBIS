import { datasetFiles } from "@/lib/mocks/mockDatasets";
import {
  entityFiles,
  uploadedFiles,
  uploads,
} from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockFiles,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import { MOCK_IMAGE } from "@/lib/mocks/mockUploads";
import type { OpenbisFile, OpenbisPermId } from "@/lib/model/OpenBISModel";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import {
  TRASH_FOLDER,
  type FileChange,
  type FileChangeResult,
} from "./fileChanges";
import { findFolders, isInternalPath, isWithin, nameOf } from "./fileTree";
import type { FilePreview } from "./getFilePreview";
import type { EntityFiles, FileContent, FileOwner } from "./model";
import type { FilePart, UploadedFile, UploadOwner } from "./uploadParams";

/** Files of an object, collection, or dataset from the mock data. */
export function getEntityFilesMock(owner: FileOwner): EntityFiles {
  if (owner.kind !== "DATASET") {
    const all = getMockFiles(owner.permId)?.filter(
      ({ path }) => !isInternalPath(path),
    );
    if (!all) return { files: null };
    return {
      files: all.filter(({ directory }) => !directory),
      folders: all.filter(({ directory }) => directory).map(({ path }) => path),
    };
  }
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

const toUploadedFile = (
  ownerPermId: string,
  path: string,
  size: number,
): OpenbisFile => ({
  ownerPermId: ownerPermId as OpenbisPermId,
  path: `/${path}`,
  name: nameOf(`/${path}`),
  directory: false,
  size,
  lastModified: new Date(),
});

/** Lists a file among those of a dataset. */
export function addDatasetFile(
  ownerPermId: string,
  path: string,
  size: number,
): void {
  uploadedFiles.push(toUploadedFile(ownerPermId, path, size));
}

/** The files and folders of an object or a collection, to change them. */
function getChangeableFiles({ kind, permId }: UploadOwner): OpenbisFile[] {
  const owners = kind === "OBJECT" ? getMockObjects() : getMockCollections();
  const owner = owners.find((entity) => entity.permId === permId);
  if (!owner || owner.frozenForFiles)
    throw new OpenbisError("permission", "The files are frozen");
  return getMockFiles(permId) ?? [];
}

/** Adds the folders that paths of files name, as AFS does. */
function setMockFiles(ownerPermId: string, files: OpenbisFile[]): void {
  const known = new Set(files.map(({ path }) => path));
  const missing = findFolders(files)
    .filter((path) => !known.has(path))
    .map((path) => ({
      ownerPermId: ownerPermId as OpenbisPermId,
      path,
      name: nameOf(path),
      directory: true,
      lastModified: new Date(),
    }));
  entityFiles.set(ownerPermId, [...files, ...missing]);
}

/** See `changeFiles`. */
export function changeFilesMock(
  owner: UploadOwner,
  change: FileChange,
): FileChangeResult {
  const files = getChangeableFiles(owner);
  const has = (path: string) => files.some((file) => file.path === path);
  const { type, path } = change;
  if (type !== "createFolder" && !has(path))
    throw new OpenbisError("notFound", "There is no such file");
  if (type === "createFolder") {
    if (has(path)) throw new OpenbisError("conflict", "It exists already");
    const ownerPermId = owner.permId as OpenbisPermId;
    setMockFiles(owner.permId, [
      ...files,
      { ownerPermId, path, name: nameOf(path), directory: true },
    ]);
    return { ok: true };
  }
  const to =
    type === "trash"
      ? `${TRASH_FOLDER}${path}${has(TRASH_FOLDER + path) ? `#${Date.now()}` : ""}`
      : change.to;
  if (has(to)) throw new OpenbisError("conflict", "It exists already");
  setMockFiles(
    owner.permId,
    files.map((file) => {
      if (file.path !== path && !isWithin(file.path, path)) return file;
      const moved = to + file.path.slice(path.length);
      return { ...file, path: moved, name: nameOf(moved) };
    }),
  );
  return type === "trash" ? { ok: true, trashPath: to } : { ok: true };
}

/** The same picture for every file. */
export const getFilePreviewMock = (): FilePreview => ({
  type: "image/svg+xml",
  content: new Blob([MOCK_IMAGE]).stream(),
});

/** See `finishEntityUpload`. */
export function finishEntityUploadMock(
  owner: UploadOwner,
  uploadId: string,
  { path, size }: UploadedFile,
): void {
  const files = getChangeableFiles(owner);
  const isThere = files.some((file) => file.path === `/${path}`);
  if (!uploads.has(uploadId)) {
    if (isThere) return;
    throw new OpenbisError("notFound", "There is no such upload");
  }
  if (isThere) throw new OpenbisError("conflict", "There is such a file");
  uploads.delete(uploadId);
  setMockFiles(owner.permId, [
    ...files,
    toUploadedFile(owner.permId, path, size),
  ]);
}

export const discardUploadMock = (uploadId: string) => {
  uploads.delete(uploadId);
};
