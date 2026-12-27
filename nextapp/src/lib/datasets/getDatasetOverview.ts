import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchDatasetOverview } from "@/lib/openbis/fetchDatasetOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getDatasetOverviewMock } from "./mockProvider";
import type { DatasetOverview } from "./model";

/**
 * Fetch a dataset with its property values and the assignments of its type,
 * its relations and files.
 * Cached per request: the page and its title load it once.
 * Without an openBIS server it returns mock data.
 *
 * @param datasetPermId The permId of the dataset to fetch
 * @returns Dataset overview data, or `null` if there is no such dataset or
 *   the user may not see it
 */
export const getDatasetOverview = cache(
  async (datasetPermId: OpenbisPermId): Promise<DatasetOverview | null> => {
    if (!getOpenbisServer()) return getDatasetOverviewMock(datasetPermId);
    const overview = await runAsUser((session) =>
      fetchDatasetOverview(session, datasetPermId),
    );
    // Saving and files are not connected to openBIS yet.
    return overview && { ...overview, canEdit: false, files: null };
  },
);
