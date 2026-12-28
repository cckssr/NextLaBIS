import { datasetFiles } from "@/lib/mocks/mockDatasets";
import { getMockFiles } from "@/lib/mocks/mockEntities";
import type { EntityFiles, FileContent, FileOwner } from "./model";

/** Files of an object, collection, or dataset from the mock data. */
export function getEntityFilesMock(owner: FileOwner): EntityFiles {
  if (owner.kind !== "DATASET") return { files: getMockFiles(owner.permId) };
  return {
    files:
      owner.datasetKind === "PHYSICAL"
        ? datasetFiles.filter(
            (file) => file.ownerPermId === owner.permId && !file.directory,
          )
        : null,
  };
}

/** Mock files have only a name and a size, so every one has the same text. */
export const getFileContentMock = (path: string): FileContent =>
  new Blob([`Mock data instead of ${path}\n`]).stream();
