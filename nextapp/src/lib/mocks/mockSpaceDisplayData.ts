/**
 * Dashboard view models (SpaceDisplayData) derived from the shared space
 * overview mock, so the dashboard cards show the same spaces as the space
 * pages. Tags and rights are not part of the openBIS space model yet, so they
 * are added here per space code.
 */

import { SpaceDisplayData } from "@/types/openbis";
import { OpenbisUser } from "../model/OpenBISModel";
import { spaceOverviewMock } from "./mockSpace";

const displayExtras: Record<
  string,
  Pick<SpaceDisplayData, "tags" | "spaceRights">
> = {
  SPACE_ONE: { tags: ["Quantum", "Optics", "Active"], spaceRights: "admin" },
  NANO_LAB: {
    tags: ["Nanofabrication", "Thin Films"],
    spaceRights: "power_user",
  },
  ASTRO_DET: { tags: ["Astroparticle", "Detectors"], spaceRights: "user" },
  TEACH_LABS: { tags: [], spaceRights: "observer" },
};

function displayName(user: OpenbisUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return name || user.userId;
}

/** One entry per space in `spaceOverviewMock`, in the same order. */
export const spaceDisplayDataMock: SpaceDisplayData[] = spaceOverviewMock.map(
  ({ space, projects }) => {
    const lastModifiedProject = [...projects].sort(
      (a, b) => b.modificationDate.getTime() - a.modificationDate.getTime(),
    )[0];
    return {
      code: space.code,
      modificationDate: space.modificationDate,
      modifiedBy: displayName(
        lastModifiedProject?.modifiedBy ?? space.registratedBy,
      ),
      numberOfProjects: projects.length,
      numberOfCollections: projects.reduce(
        (sum, project) => sum + project.numberOfCollections,
        0,
      ),
      description: space.description ?? undefined,
      ...displayExtras[space.code],
    };
  },
);
