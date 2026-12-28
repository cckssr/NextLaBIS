import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { getEditAccess } from "@/lib/entities/getEditAccess";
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
    const [overview, access] = await runAsUser((session) =>
      Promise.all([
        fetchDatasetOverview(session, datasetPermId),
        getEditAccess(session, "DATASET", datasetPermId),
      ]),
    );
    // Files are not connected to openBIS yet.
    return overview && { ...overview, ...access, files: null };
  },
);
