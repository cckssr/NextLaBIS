/**
 * Dashboard view models (SpaceDisplayData) derived from the shared space
 * overview mock, so the dashboard cards show the same spaces as the space
 * pages. Tags and rights are not part of the openBIS space model yet, so they
 * are added here per space code.
 */

import { SpaceDisplayData } from "@/types/openbis";
import { formatUserName } from "@/lib/utils/userFunctions";
import { allMockCollections } from "./mockEntities";
import { mockSpaceContents } from "./mockSpace";

const displayExtras: Record<
  string,
  Pick<SpaceDisplayData, "tags" | "spaceRights">
> = {
  SPACE_ONE: { tags: ["Quantum", "Optics", "Active"], spaceRights: "ADMIN" },
  NANO_LAB: {
    tags: ["Nanofabrication", "Thin Films"],
    spaceRights: "POWER_USER",
  },
  ASTRO_DET: { tags: ["Astroparticle", "Detectors"], spaceRights: "USER" },
  TEACH_LABS: { tags: [], spaceRights: "OBSERVER" },
};

/** One entry per space in `mockSpaceContents`, in the same order. */
export const spaceDisplayDataMock: SpaceDisplayData[] = mockSpaceContents.map(
  ({ space, projects }) => {
    const lastModifiedProject = [...projects].sort(
      (a, b) => b.modificationDate.getTime() - a.modificationDate.getTime(),
    )[0];
    return {
      code: space.code,
      modificationDate: space.modificationDate,
      modifiedBy: formatUserName(
        lastModifiedProject?.modifier ?? space.registrator,
      ),
      numberOfProjects: projects.length,
      numberOfCollections: allMockCollections.filter((collection) =>
        projects.some((p) => p.permId === collection.project?.permId),
      ).length,
      description: space.description,
      ...displayExtras[space.code],
    };
  },
);
