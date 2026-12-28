import { expect, it } from "vitest";

import {
  datasetContainer,
  objectInCollection,
  projectNoLeader,
  sharedObject,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { allMockDatasets, allMockSpaces } from "@/lib/mocks/mockEntities";
import { getSpaceCode } from "./spaceCode";

it("reads the space of every kind of entity", () => {
  const { space, projects } = allMockSpaces[0];
  expect(getSpaceCode(space)).toBe(space.code);
  expect(getSpaceCode(projects[0])).toBe(space.code);
  expect(getSpaceCode(projectNoLeader)).toBe(projectNoLeader.space?.code);
  expect(getSpaceCode(objectInCollection)).toBe(objectInCollection.space?.code);
  expect(getSpaceCode(datasetContainer)).not.toBeNull();
  for (const dataset of allMockDatasets)
    expect(getSpaceCode(dataset)).not.toBeNull();
});

it("is null for a shared object", () => {
  expect(getSpaceCode(sharedObject)).toBeNull();
});
