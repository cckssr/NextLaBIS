/**
 * Mock pathnames for the application shell stories.
 *
 * The routes match the app's entity routes (`/space/[spaceCode]`,
 * `/project/[permId]`, ...) and use the Space → Project → Collection → Object → Dataset
 * mocks, so stories show the same entities as the rest of the mock data.
 * The shell renders no breadcrumbs itself; entity pages do (see
 * lib/breadcrumbs/getBreadcrumbs.ts).
 */
import { entityHref } from "@/lib/utils/entityHref";
import { qd_batch_001_objects } from "./mockCollectionObjects";
import { qdCharCollections, qdCharProject } from "./mockCollection";
import { datasetsMock } from "./mockDatasets";
import { mockSpaceContents } from "./mockSpace";

export const shellRoutesMock = {
  dashboard: "/dashboard",
  space: entityHref("SPACE", mockSpaceContents[0].space.code),
  project: entityHref("PROJECT", qdCharProject.permId),
  collection: entityHref("COLLECTION", qdCharCollections[0].permId),
  object: entityHref("OBJECT", qd_batch_001_objects[0].permId),
  dataset: entityHref("DATASET", datasetsMock[0].permId),
} as const;
