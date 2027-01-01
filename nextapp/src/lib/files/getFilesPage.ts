import { getCollectionOverview } from "@/lib/collections/getCollectionOverview";
import { getDatasetOverview } from "@/lib/datasets/getDatasetOverview";
import { getEntityName } from "@/lib/entities/getEntityName";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getObjectOverview } from "@/lib/objects/getObjectOverview";
import { getEntityFiles } from "./getEntityFiles";
import type { FileOwner, FileOwnerKind, FilesPageData } from "./model";

/** The entity, and what the user may do with its files. */
async function getOwner(kind: FileOwnerKind, permId: OpenbisPermId) {
  switch (kind) {
    case "OBJECT": {
      const overview = await getObjectOverview(permId);
      return overview && { ...overview, owner: overview.object };
    }
    case "COLLECTION": {
      const overview = await getCollectionOverview(permId);
      return overview && { ...overview, owner: overview.collection };
    }
    case "DATASET": {
      const overview = await getDatasetOverview(permId);
      // Files of datasets never change.
      return (
        overview && {
          ...overview,
          owner: { ...overview.dataset, frozenForFiles: true },
          canUploadFiles: false,
        }
      );
    }
  }
}

/** Title of the browser tab; it does not load the files. */
export async function getFilesTitle(
  kind: FileOwnerKind,
  permId: OpenbisPermId,
): Promise<string> {
  const found = await getOwner(kind, permId);
  if (!found) return "Not found";
  const { owner, assignments } = found;
  return `Files of ${getEntityName(assignments, owner.properties) ?? owner.code}`;
}

/**
 * The page with all files of an object, a collection, or a dataset.
 *
 * @returns `null` if there is no such entity, or if it cannot have files
 */
export async function getFilesPage(
  kind: FileOwnerKind,
  permId: OpenbisPermId,
): Promise<FilesPageData | null> {
  const found = await getOwner(kind, permId);
  if (!found) return null;
  const { owner, assignments, canEdit, canUploadFiles } = found;
  const { files, folders, filesError } = await getEntityFiles(
    owner as FileOwner,
  );
  if (!files) return null;
  return {
    kind,
    permId: owner.permId,
    code: owner.code,
    name: getEntityName(assignments, owner.properties),
    files,
    folders,
    filesError,
    canOrganise: canEdit && !owner.frozenForFiles,
    canUpload: canUploadFiles,
  };
}
