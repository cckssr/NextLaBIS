import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { getEditAccess } from "@/lib/entities/getEditAccess";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getObjectOverviewMock } from "./mockProvider";
import type { ObjectOverview } from "./model";

/**
 * Fetch an object with its property values and the assignments of its type,
 * its relations, datasets and files.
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
    const [overview, access] = await runAsUser((session) =>
      Promise.all([
        fetchObjectOverview(session, permId),
        getEditAccess(session, "OBJECT", permId),
      ]),
    );
    // Creating and files are not connected to openBIS yet.
    return (
      overview && { ...overview, ...access, canCreate: false, files: null }
    );
  },
);
