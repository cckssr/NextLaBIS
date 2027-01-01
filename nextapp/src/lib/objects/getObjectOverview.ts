import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { canUploadFiles } from "@/lib/files/canUploadFiles";
import { getEditAccess } from "@/lib/entities/getEditAccess";
import { fetchCanCreate } from "@/lib/openbis/fetchCanCreate";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getObjectOverviewMock } from "./mockProvider";
import type { ObjectOverview } from "./model";

/**
 * Fetch an object with its property values and the assignments of its type,
 * its relations and datasets.
 * Cached per request: the page and its title load it once.
 * Without an openBIS server it returns mock data.
 *
 * @param permId - The permId of the object
 * @returns The object overview, or null if there is no such object or the
 *   user may not see it
 */
export const getObjectOverview = cache(
  async (permId: string): Promise<ObjectOverview | null> => {
    if (!getOpenbisServer()) return getObjectOverviewMock(permId);
    return runAsUser(async (session) => {
      const [overview, access] = await Promise.all([
        fetchObjectOverview(session, permId),
        getEditAccess(session, "OBJECT", permId),
      ]);
      if (!overview) return null;
      // A copy starts in the same place.
      const { acceptsDatasets, ...shown } = overview;
      const { project, space } = overview.object;
      const place = project?.identifier ?? (space && `/${space.code}`);
      const [canCreate, mayCreateDatasets] = await Promise.all([
        place != null && fetchCanCreate(session, "OBJECT", place),
        place != null && fetchCanCreate(session, "DATASET", place),
      ]);
      return {
        ...shown,
        ...access,
        canCreate,
        canCreateDataset: mayCreateDatasets && acceptsDatasets,
        canUploadFiles: canUploadFiles(
          overview.object,
          access.canEdit,
          mayCreateDatasets,
        ),
      };
    });
  },
);
