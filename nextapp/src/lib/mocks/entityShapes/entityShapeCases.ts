/**
 * Entity shapes the API spike found on real openBIS servers (7.1.0 and
 * 20.10.13.1) that are easy to forget: objects without collection, project
 * or space, moved objects, relations that are not loaded, datasets owned by
 * an object, a collection or both, dataset kinds, roles with a level, AFS
 * files and server capabilities.
 *
 * `mockEntities.ts` adds the objects and datasets to the ones the app shows.
 * Evidence: `tools/openbis-spike/analysis/entities.md` on
 * `feature/api-spike`.
 */
import type {
  OpenbisDataset,
  OpenbisFile,
  OpenbisObject,
  OpenbisRoleAssignment,
} from "@/lib/model/OpenBISModel";
import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import { commonUsers } from "../commonUsers";
import {
  mockCollection,
  mockDataset,
  mockObject,
  mockProject,
  mockSpace,
  permId,
  refTo,
} from "../entityBuilders";
import { qdCharProject, findMockCollection } from "../mockCollection";
import { qd_batch_001_objects } from "../mockCollectionObjects";
import { mockSpaceContents, type MockSpaceContent } from "../mockSpace";

const { johnDoe, system } = commonUsers;
const date = (iso: string) => new Date(iso);

const [{ space: spaceOne }] = mockSpaceContents;
const projectQdChar = qdCharProject;
const collectionBatch001 = findMockCollection("QD_BATCH_001");

/** A space nobody described; `description` is absent, not "". */
export const spaceArchive = mockSpace({
  code: "ARCHIVE_2023",
  registrationDate: date("2023-01-09T08:00:00Z"),
  modificationDate: date("2023-01-09T08:00:00Z"),
  registrator: system,
  frozen: true,
});

/** A project without leader (`null`) and without description. */
export const projectNoLeader = mockProject(spaceArchive, {
  permId: permId("20230109081500002-6002"),
  code: "OLD_SETUP",
  leader: null,
  registrationDate: date("2023-01-09T08:15:00Z"),
  modificationDate: date("2023-01-09T08:15:00Z"),
  registrator: system,
  frozen: true,
  frozenForCollections: true,
});

/** The archived space and its project. */
export const archiveContent: MockSpaceContent = {
  space: spaceArchive,
  projects: [projectNoLeader],
};

export const collectionOldRuns = mockCollection(projectNoLeader, {
  permId: permId("20230109082000003-4503"),
  code: "OLD_RUNS",
  type: { code: "COLLECTION" },
  registrationDate: date("2023-01-09T08:20:00Z"),
  modificationDate: date("2023-01-09T08:20:00Z"),
});

const byJohnDoe = { registrator: johnDoe, modifier: johnDoe };

/** The usual case: space, project and collection; all relations loaded. */
export const objectInCollection = qd_batch_001_objects[0];

/** In a project, but in no collection (`collection: null`). */
export const objectWithoutCollection = mockObject(
  { project: projectQdChar },
  {
    ...byJohnDoe,
    permId: permId("20240301101000011-5011"),
    code: "QD_LOOSE_001",
    type: { code: "QUANTUM_DOT_SAMPLE" },
    registrationDate: date("2024-03-01T10:10:00Z"),
    modificationDate: date("2024-03-01T10:10:00Z"),
  },
);

/** In a space only: no project, no collection. Identifier /SPACE/CODE. */
export const objectInSpaceOnly = mockObject(
  { space: spaceOne },
  {
    ...byJohnDoe,
    permId: permId("20240301101500012-5012"),
    code: "STORAGE_BOX_7",
    type: { code: "STORAGE" },
    registrationDate: date("2024-03-01T10:15:00Z"),
    modificationDate: date("2024-06-12T08:00:00Z"),
  },
);

/** A shared object: no space at all. Identifier /CODE. */
export const sharedObject = mockObject(
  {},
  {
    permId: permId("20231208170000013-5013"),
    code: "TOLUENE_REFERENCE",
    type: { code: "CHEMICAL" },
    registrator: system,
    modifier: system,
    registrationDate: date("2023-12-08T17:00:00Z"),
    modificationDate: date("2023-12-08T17:00:00Z"),
  },
);

const movedFields = {
  ...byJohnDoe,
  permId: permId("20240402090000014-5014"),
  code: "QD_MOVED_001",
  type: { code: "QUANTUM_DOT_SAMPLE" },
  registrationDate: date("2024-04-02T09:00:00Z"),
};

/**
 * The same object before and after a move to another collection: the
 * permId stays, space, project and identifier follow the new collection.
 * A lookup by the old identifier returns nothing, without error.
 */
export const movedObject = {
  before: mockObject(
    { collection: collectionOldRuns },
    { ...movedFields, modificationDate: date("2024-04-02T09:00:00Z") },
  ),
  after: mockObject(
    { collection: collectionBatch001 },
    { ...movedFields, modificationDate: date("2024-11-20T15:30:00Z") },
  ),
};

/** An object that contains others; its components refer to it. */
export const containerObject = mockObject(
  { collection: collectionBatch001 },
  {
    ...byJohnDoe,
    permId: permId("20240305115500015-5015"),
    code: "PLATE_01",
    type: { code: "PLATE" },
    registrationDate: date("2024-03-05T11:55:00Z"),
    modificationDate: date("2024-03-05T12:00:00Z"),
  },
);

/** A component in a container: identifier `/…/CONTAINER:CODE`. */
export const componentObject = mockObject(
  { collection: collectionBatch001 },
  {
    ...byJohnDoe,
    permId: permId("20240305120000016-5016"),
    code: "WELL_A1",
    identifier: "/SPACE_ONE/QD_CHAR_2024/PLATE_01:WELL_A1",
    type: { code: "WELL" },
    container: refTo(containerObject),
    registrationDate: date("2024-03-05T12:00:00Z"),
    modificationDate: date("2024-03-05T12:00:00Z"),
  },
);

/** Created by the ELN: generated code, no NAME in the code. */
export const elnGeneratedObject = mockObject(
  { collection: collectionBatch001 },
  {
    ...byJohnDoe,
    permId: permId("20240520110000017-5017"),
    code: "ENTRY17",
    type: { code: "ENTRY" },
    registrationDate: date("2024-05-20T11:00:00Z"),
    modificationDate: date("2024-05-20T11:00:00Z"),
  },
);

/**
 * Relations that were not fetched stay `undefined`; the API sends `null`
 * for both, the adapter decides from its fetch options.
 */
export const objectRelationsNotLoaded: OpenbisObject = {
  ...objectInCollection,
  space: undefined,
  project: undefined,
  collection: undefined,
  parents: undefined,
  children: undefined,
  container: undefined,
  components: undefined,
  registrator: undefined,
  modifier: undefined,
};

export const allObjectShapes: OpenbisObject[] = [
  objectInCollection,
  objectWithoutCollection,
  objectInSpaceOnly,
  sharedObject,
  movedObject.after,
  containerObject,
  componentObject,
  elnGeneratedObject,
];

/** Owned by an object in a collection: the server fills both. */
export const datasetOfObjectInCollection = mockDataset(objectInCollection, {
  ...byJohnDoe,
  permId: permId("20240116101500001-6101"),
  type: { code: "RAW_DATA" },
  registrationDate: date("2024-01-16T10:15:00Z"),
});

/** Owned by an object without collection: `collection` is null. */
export const datasetOfObjectOnly = mockDataset(objectWithoutCollection, {
  ...byJohnDoe,
  permId: permId("20240302090000002-6102"),
  type: { code: "RAW_DATA" },
  registrationDate: date("2024-03-02T09:00:00Z"),
});

/** Owned by a collection only: `object` is null. */
export const datasetOfCollectionOnly = mockDataset(collectionBatch001, {
  ...byJohnDoe,
  permId: permId("20240117143000003-6103"),
  type: { code: "PROCESSED_DATA" },
  registrationDate: date("2024-01-17T14:30:00Z"),
});

/** A CONTAINER dataset groups other datasets as components. */
export const datasetContainer = mockDataset(collectionBatch001, {
  ...byJohnDoe,
  permId: permId("20240118090000004-6104"),
  datasetKind: "CONTAINER",
  type: { code: "MEASUREMENT_SET" },
  components: [
    refTo(datasetOfObjectInCollection),
    refTo(datasetOfCollectionOnly),
  ],
  registrationDate: date("2024-01-18T09:00:00Z"),
});

/** A LINK dataset points to data stored outside openBIS. */
export const datasetLink = mockDataset(objectWithoutCollection, {
  ...byJohnDoe,
  permId: permId("20240119100000005-6105"),
  datasetKind: "LINK",
  type: { code: "EXTERNAL_DATA" },
  registrationDate: date("2024-03-19T10:00:00Z"),
});

export const allDatasetShapes: OpenbisDataset[] = [
  datasetOfObjectInCollection,
  datasetOfObjectOnly,
  datasetOfCollectionOnly,
  datasetContainer,
  datasetLink,
];

/** Role assignments of one user on all three levels. */
export const roleAssignments: OpenbisRoleAssignment[] = [
  { role: "OBSERVER", level: "INSTANCE" },
  { role: "POWER_USER", level: "SPACE", space: refTo(spaceOne) },
  { role: "ADMIN", level: "PROJECT", project: refTo(projectQdChar) },
  { role: "DISABLED", level: "SPACE", space: refTo(spaceArchive) },
];

/** Files of an object in AFS (openBIS 7 only; not in dataset searches). */
export const afsFiles: OpenbisFile[] = [
  {
    ownerPermId: objectInCollection.permId,
    path: "/spectra",
    name: "spectra",
    directory: true,
    lastModified: date("2026-02-13T09:20:00Z"),
  },
  {
    ownerPermId: objectInCollection.permId,
    path: "/spectra/pl_595nm.csv",
    name: "pl_595nm.csv",
    directory: false,
    size: 48213,
    lastModified: date("2026-02-13T09:20:00Z"),
  },
  {
    ownerPermId: objectInCollection.permId,
    path: "/spectra/pl_map.tiff",
    name: "pl_map.tiff",
    directory: false,
    size: 2_310_400,
    lastModified: date("2026-02-13T09:42:00Z"),
  },
  {
    ownerPermId: collectionBatch001.permId,
    path: "/batch_protocol.pdf",
    name: "batch_protocol.pdf",
    directory: false,
    size: 1048576,
    lastModified: date("2026-01-30T16:05:00Z"),
  },
];

/** The two supported server lines (decision record 13). */
export const serverCapabilities = {
  openbis7: {
    majorVersion: 7,
    release: "7.1.0",
    arrayAndJsonTypes: true,
    typeGroups: true,
    multiValue: true,
    assignmentPatternUnique: true,
    afs: true,
    material: false,
    dollarInternalCodes: false,
  },
  openbis2010: {
    majorVersion: 3,
    release: "20.10.13.1",
    arrayAndJsonTypes: false,
    typeGroups: false,
    multiValue: false,
    assignmentPatternUnique: false,
    afs: false,
    material: true,
    dollarInternalCodes: true,
  },
} satisfies Record<string, ServerCapabilities>;
