import { describe, expect, it } from "vitest";

import {
  objectInCollection,
  projectNoLeader,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { getFreezeState } from "./freezeState";

describe("getFreezeState", () => {
  it("is null if nothing is locked", () => {
    expect(getFreezeState(objectInCollection)).toBeNull();
  });

  it("names what is locked besides the entity itself", () => {
    expect(getFreezeState(projectNoLeader)).toEqual({
      label: "Frozen",
      description:
        "Cannot be edited or deleted. Cannot add or remove collections.",
    });
  });

  it("tells an entity that only accepts no datasets from a frozen one", () => {
    expect(
      getFreezeState({
        ...objectInCollection,
        frozenForDatasets: true,
        frozenForChildren: true,
      }),
    ).toEqual({
      label: "Partly frozen",
      description: "Cannot add or remove datasets, children.",
    });
  });
});
