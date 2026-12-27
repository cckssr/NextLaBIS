import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getProjectOverviewMock } from "./mockProvider";
import type { ProjectOverview } from "./model";

/**
 * Fetch the project page data: the project, its collections and objects.
 * Cached per request: the page and its title load it once.
 * Without an openBIS server it returns mock data.
 *
 * @param projectPermId The permId of the project to fetch
 * @returns Project overview data, or `null` if there is no such project or
 *   the user may not see it
 */
export const getProjectOverview = cache(
  async (projectPermId: OpenbisPermId): Promise<ProjectOverview | null> => {
    if (!getOpenbisServer()) return getProjectOverviewMock(projectPermId);
    const overview = await runAsUser((session) =>
      fetchProjectOverview(session, projectPermId),
    );
    // Saving is not connected to openBIS yet.
    return overview && { ...overview, canEdit: false };
  },
);
