import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { getEditAccess } from "@/lib/entities/getEditAccess";
import { fetchProjectOverview } from "@/lib/openbis/fetchProjectOverview";
import { fetchCanCreate } from "@/lib/openbis/fetchCanCreate";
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
    return runAsUser(async (session) => {
      const [overview, access] = await Promise.all([
        fetchProjectOverview(session, projectPermId),
        getEditAccess(session, "PROJECT", projectPermId),
      ]);
      return (
        overview && {
          ...overview,
          ...access,
          canCreate: await fetchCanCreate(
            session,
            "COLLECTION",
            overview.project.identifier,
          ),
        }
      );
    });
  },
);
