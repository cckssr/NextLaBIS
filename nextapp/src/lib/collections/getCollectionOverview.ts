import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { canUploadFiles } from "@/lib/files/canUploadFiles";
import { getEditAccess } from "@/lib/entities/getEditAccess";
import { fetchCanCreate } from "@/lib/openbis/fetchCanCreate";
import { fetchCollectionOverview } from "@/lib/openbis/fetchCollectionOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getCollectionOverviewMock } from "./mockProvider";
import { CollectionOverview } from "./model";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";

/**
 * Fetch the collection page data: the collection with its
 * properties, objects and datasets.
 * Cached per request: the page and its title load it once.
 * Without an openBIS server it returns mock data.
 *
 * @param collectionPermId The permId of the collection to fetch
 * @returns Collection overview data, or `null` if there is no such collection or
 *   the user may not see it
 */
export const getCollectionOverview = cache(
  async (
    collectionPermId: OpenbisPermId,
  ): Promise<CollectionOverview | null> => {
    if (!getOpenbisServer()) return getCollectionOverviewMock(collectionPermId);
    return runAsUser(async (session) => {
      const [overview, access] = await Promise.all([
        fetchCollectionOverview(session, collectionPermId),
        getEditAccess(session, "COLLECTION", collectionPermId),
      ]);
      if (!overview) return null;
      const { project, frozenForDatasets } = overview.collection;
      const place = project?.identifier;
      const [canCreate, mayCreateDatasets] = await Promise.all([
        place !== undefined && fetchCanCreate(session, "OBJECT", place),
        place !== undefined && fetchCanCreate(session, "DATASET", place),
      ]);
      return {
        ...overview,
        ...access,
        canCreate,
        canCreateDataset: mayCreateDatasets && !frozenForDatasets,
        canUploadFiles: canUploadFiles(
          overview.collection,
          access.canEdit,
          mayCreateDatasets,
        ),
      };
    });
  },
);
