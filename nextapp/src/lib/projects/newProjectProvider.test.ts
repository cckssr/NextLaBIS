import { afterEach, describe, expect, it } from "vitest";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { getNewCollectionMock } from "@/lib/collections/newCollectionProvider";
import { createdProjects } from "@/lib/mocks/createdEntities";
import { getSpaceOverviewMock } from "@/lib/spaces/mockProvider";
import { entityHref } from "@/lib/utils/entityHref";
import { getProjectOverviewMock } from "./mockProvider";
import { createProjectMock, getNewProjectMock } from "./newProjectProvider";

const creation = {
  placeId: "/space/NANO_LAB",
  code: "ald_2026",
  description: "Oxide films",
};

afterEach(() => {
  createdProjects.length = 0;
});

describe("createProjectMock", () => {
  it("gives the project a page, and offers it for collections", () => {
    const result = createProjectMock(creation);
    if (!result.ok) throw new Error("Not created");
    const { project } = getProjectOverviewMock(result.permId)!;
    expect(project).toMatchObject({
      identifier: "/NANO_LAB/ALD_2026",
      description: "Oxide films",
    });
    expect(getSpaceOverviewMock("NANO_LAB")?.projects).toContain(project);
    expect(
      getBreadcrumbsMock("PROJECT", result.permId).map(({ code }) => code),
    ).toEqual(["NANO_LAB", "ALD_2026"]);
    expect(
      getNewCollectionMock({
        typeCode: "COLLECTION",
        projectId: entityHref("PROJECT", result.permId),
      })?.place?.code,
    ).toBe("ALD_2026");
  });

  it("refuses a missing, invalid, or taken code", () => {
    for (const code of ["", "A B", "thinfilm_ald"]) {
      expect(createProjectMock({ ...creation, code })).toMatchObject({
        ok: false,
        codeError: expect.any(String),
      });
    }
    // The same code in another space is fine.
    expect(
      createProjectMock({ placeId: "/space/SPACE_ONE", code: "THINFILM_ALD" })
        .ok,
    ).toBe(true);
  });
});

describe("getNewProjectMock", () => {
  it("takes an unknown space as none", () => {
    expect(getNewProjectMock("/space/NOPE").space).toBeNull();
  });
});
