import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { getEditAccess } from "@/lib/entities/getEditAccess";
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
    const [overview, access] = await runAsUser((session) =>
      Promise.all([
        fetchSpaceOverview(session, spaceCode),
        getEditAccess(session, "SPACE", spaceCode),
      ]),
    );
    // Creating is not connected to openBIS yet.
    return overview && { ...overview, ...access, canCreate: false };
  },
);
