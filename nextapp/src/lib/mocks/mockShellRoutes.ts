/**
 * Mock pathnames for the application shell stories.
 *
 * The shell renders breadcrumbs from the current pathname. These routes are
 * built from the existing Space → Project → Collection → Object mocks so the
 * breadcrumb trail shows the same codes as the rest of the mock data.
 */
import { qd_batch_001_objects } from "./mockCollectionObjects";
import { collectionOverviewMock } from "./mockCollection";
import { spaceOverviewMock } from "./mockSpace";

const spaceCode = spaceOverviewMock[0].space.code;
const projectCode = collectionOverviewMock.project.code;
const collectionCode = collectionOverviewMock.collections[0].code;
const objectCode = qd_batch_001_objects[0].code;

const spacePath = `/spaces/${spaceCode}`;
const projectPath = `${spacePath}/projects/${projectCode}`;
const collectionPath = `${projectPath}/collections/${collectionCode}`;
const objectPath = `${collectionPath}/objects/${objectCode}`;

export const shellRoutesMock = {
  /** Route without breadcrumbs (breadcrumbs only render for /spaces/...). */
  dashboard: "/dashboard",
  space: spacePath,
  project: projectPath,
  collection: collectionPath,
  object: objectPath,
} as const;
