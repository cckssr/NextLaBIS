import { describe, expect, it } from "vitest";

import {
  objectInCollection,
  projectNoLeader,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { canFilesBeFrozen, getFreezeState } from "./freezeState";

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

  it("knows an object of which only the files are frozen", () => {
    expect(
      getFreezeState({ ...objectInCollection, frozenForFiles: true }),
    ).toEqual({
      label: "Partly frozen",
      description: "Cannot add, change, or remove its files.",
    });
  });
});

describe("canFilesBeFrozen", () => {
  it("needs a server with such files, and files that are not frozen", () => {
    const withFiles = (frozenForFiles?: boolean) =>
      canFilesBeFrozen({ ...objectInCollection, frozenForFiles });
    expect(withFiles(false)).toBe(true);
    expect(withFiles(true)).toBe(false);
    // openBIS 20.10
    expect(withFiles(undefined)).toBe(false);
    expect(canFilesBeFrozen(projectNoLeader)).toBe(false);
  });
});
