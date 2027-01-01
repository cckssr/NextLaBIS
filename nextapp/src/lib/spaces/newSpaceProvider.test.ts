import { afterEach, describe, expect, it } from "vitest";

import { getDashboardOverviewMock } from "@/lib/dashboard/mockProvider";
import { createdProjects, createdSpaces } from "@/lib/mocks/createdEntities";
import {
  createProjectMock,
  getNewProjectMock,
} from "@/lib/projects/newProjectProvider";
import { getSpaceOverviewMock } from "./mockProvider";
import { createSpaceMock } from "./newSpaceProvider";

afterEach(() => {
  createdSpaces.length = 0;
  createdProjects.length = 0;
});

describe("createSpaceMock", () => {
  it("gives the space a page, and offers it for projects", () => {
    const before = getDashboardOverviewMock().total;
    expect(
      createSpaceMock({ code: "laser_lab", description: "Lasers" }),
    ).toEqual({ ok: true, permId: "LASER_LAB", code: "LASER_LAB" });
    expect(getSpaceOverviewMock("LASER_LAB")).toMatchObject({
      space: { description: "Lasers" },
      projects: [],
    });
    const placeId = "/space/LASER_LAB";
    expect(getNewProjectMock(placeId).space?.code).toBe("LASER_LAB");
    expect(createProjectMock({ placeId, code: "A" }).ok).toBe(true);

    const { spaces, total } = getDashboardOverviewMock(1);
    expect(total).toBe(before + 1);
    expect(spaces).toMatchObject([{ code: "LASER_LAB", numberOfProjects: 1 }]);
  });

  it("refuses a missing, invalid, or taken code", () => {
    for (const code of ["", "A B", "nano_lab"])
      expect(createSpaceMock({ code })).toMatchObject({
        ok: false,
        codeError: expect.any(String),
      });
  });
});
