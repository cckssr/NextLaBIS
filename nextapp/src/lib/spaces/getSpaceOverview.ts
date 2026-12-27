import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchSpaceOverview } from "@/lib/openbis/fetchSpaceOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getSpaceOverviewMock } from "./mockProvider";
import { SpaceOverview } from "./model";

/**
 * Fetch complete space overview data.
 * Cached per request: the page and its title load it once.
 * Without an openBIS server it returns mock data.
 *
 * @param spaceCode The code of the space to fetch
 * @returns Space overview data, or `null` if there is no such space or
 *   the user may not see it
 */
export const getSpaceOverview = cache(
  async (spaceCode: string): Promise<SpaceOverview | null> => {
    if (!getOpenbisServer()) return getSpaceOverviewMock(spaceCode);
    const overview = await runAsUser((session) =>
      fetchSpaceOverview(session, spaceCode),
    );
    // Saving is not connected to openBIS yet.
    return overview && { ...overview, canEdit: false };
  },
);
