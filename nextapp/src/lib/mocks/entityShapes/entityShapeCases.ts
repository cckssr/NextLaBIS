/**
 * Entity shapes the API spike found on real openBIS servers (7.1.0 and
 * 20.10.13.1) that the current model cannot express: objects without
 * collection, project or space, moved objects, relations by permId with
 * three load states, datasets owned by an object, a collection or both,
 * dataset kinds, roles with a level, AFS files and server capabilities.
 *
 * The entities reuse permIds and codes of the existing mocks (SPACE_ONE,
 * QD_CHAR_2024, QD_BATCH_001, QD_B1_001) where they stand for the same
 * thing. Evidence: `tools/openbis-spike/analysis/entities.md` on
 * `feature/api-spike`.
 */
import type {
  AfsFileShape,
  CollectionShape,
  DatasetShape,
  EntityRef,
  ObjectShape,
  PersonRef,
  ProjectShape,
  RoleAssignmentShape,
  ServerCapabilitiesShape,
  SpaceShape,
} from "./EntityShape";

const johnDoe: PersonRef = {
  userId: "john.doe",
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.org",
};
const system: PersonRef = { userId: "system" };

const date = (iso: string) => new Date(iso);

// Spaces: the permId is the code (B1); no modifier.
export const spaceOne: SpaceShape = {
  kind: "SPACE",
  permId: "SPACE_ONE",
  code: "SPACE_ONE",
  description: "Quantum dot characterization",
  registrationDate: date("2023-12-08T16:50:28Z"),
  modificationDate: date("2024-11-02T09:00:00Z"),
  registrator: johnDoe,
  frozen: false,
};

/** A space nobody described; `description` is absent, not "". */
export const spaceArchive: SpaceShape = {
  kind: "SPACE",
  permId: "ARCHIVE_2023",
  code: "ARCHIVE_2023",
  registrationDate: date("2023-01-09T08:00:00Z"),
  modificationDate: date("2023-01-09T08:00:00Z"),
  registrator: system,
  frozen: true,
};

const refSpace = (s: SpaceShape): EntityRef<"SPACE"> => ({
  kind: "SPACE",
  permId: s.permId,
  code: s.code,
});

export const projectQdChar: ProjectShape = {
  kind: "PROJECT",
  permId: "20240110090000001-6001",
  code: "QD_CHAR_2024",
  identifier: "/SPACE_ONE/QD_CHAR_2024",
  description: "Characterization of quantum dot batches 2024",
  space: refSpace(spaceOne),
  leader: johnDoe,
  registrationDate: date("2024-01-10T09:00:00Z"),
  modificationDate: date("2024-12-10T14:20:00Z"),
  registrator: johnDoe,
  modifier: johnDoe,
  frozen: false,
};

/** A project without leader (`null`) and without description. */
export const projectNoLeader: ProjectShape = {
  kind: "PROJECT",
  permId: "20230109081500002-6002",
  code: "OLD_SETUP",
  identifier: "/ARCHIVE_2023/OLD_SETUP",
  space: refSpace(spaceArchive),
  leader: null,
  registrationDate: date("2023-01-09T08:15:00Z"),
  modificationDate: date("2023-01-09T08:15:00Z"),
  registrator: system,
  frozen: true,
};

const refProject = (p: ProjectShape): EntityRef<"PROJECT"> => ({
  kind: "PROJECT",
  permId: p.permId,
  code: p.code,
  identifier: p.identifier,
});

/** Collections have no description in the API. */
export const collectionBatch001: CollectionShape = {
  kind: "COLLECTION",
  permId: "20240115093000123-4501",
  code: "QD_BATCH_001",
  identifier: "/SPACE_ONE/QD_CHAR_2024/QD_BATCH_001",
  type: { code: "COLLECTION" },
  project: refProject(projectQdChar),
  registrationDate: date("2024-01-15T09:30:00Z"),
  modificationDate: date("2024-12-10T14:20:00Z"),
  registrator: johnDoe,
  modifier: johnDoe,
  frozen: false,
};

const refCollection = (c: CollectionShape): EntityRef<"COLLECTION"> => ({
  kind: "COLLECTION",
  permId: c.permId,
  code: c.code,
  identifier: c.identifier,
});

const objectBase = {
  kind: "OBJECT" as const,
  registrator: johnDoe,
  modifier: johnDoe,
  frozen: false,
};

/** The usual case: space, project and collection; parents and children. */
export const objectInCollection: ObjectShape = {
  ...objectBase,
  permId: "20240115093015001-5001",
  code: "QD_B1_001",
  identifier: "/SPACE_ONE/QD_CHAR_2024/QD_B1_001",
  type: { code: "QUANTUM_DOT_SAMPLE" },
  space: refSpace(spaceOne),
  project: refProject(projectQdChar),
  collection: refCollection(collectionBatch001),
  parents: [
    {
      kind: "OBJECT",
      permId: "20260110101500017-7017",
      code: "PRECURSOR_017",
      identifier: "/SPACE_ONE/QD_CHAR_2024/PRECURSOR_017",
    },
  ],
  children: [],
  container: null,
  components: [],
  registrationDate: date("2024-01-15T09:30:15Z"),
  modificationDate: date("2024-12-10T14:20:00Z"),
};

/** In a project, but in no collection (`collection: null`). */
export const objectWithoutCollection: ObjectShape = {
  ...objectBase,
  permId: "20240301101000011-5011",
  code: "QD_LOOSE_001",
  identifier: "/SPACE_ONE/QD_CHAR_2024/QD_LOOSE_001",
  type: { code: "QUANTUM_DOT_SAMPLE" },
  space: refSpace(spaceOne),
  project: refProject(projectQdChar),
  collection: null,
  registrationDate: date("2024-03-01T10:10:00Z"),
  modificationDate: date("2024-03-01T10:10:00Z"),
};

/** In a space only: no project, no collection. Identifier /SPACE/CODE. */
export const objectInSpaceOnly: ObjectShape = {
  ...objectBase,
  permId: "20240301101500012-5012",
  code: "STORAGE_BOX_7",
  identifier: "/SPACE_ONE/STORAGE_BOX_7",
  type: { code: "STORAGE" },
  space: refSpace(spaceOne),
  project: null,
  collection: null,
  registrationDate: date("2024-03-01T10:15:00Z"),
  modificationDate: date("2024-06-12T08:00:00Z"),
};

/** A shared object: no space at all. Identifier /CODE. */
export const sharedObject: ObjectShape = {
  ...objectBase,
  permId: "20231208170000013-5013",
  code: "TOLUENE_REFERENCE",
  identifier: "/TOLUENE_REFERENCE",
  type: { code: "CHEMICAL" },
  space: null,
  project: null,
  collection: null,
  registrator: system,
  modifier: system,
  registrationDate: date("2023-12-08T17:00:00Z"),
  modificationDate: date("2023-12-08T17:00:00Z"),
};

/**
 * The same object before and after a move to another collection: the
 * permId stays, space, project and identifier follow the new collection.
 * A lookup by the old identifier returns nothing, without error.
 */
export const movedObject = {
  before: {
    ...objectBase,
    permId: "20240402090000014-5014",
    code: "QD_MOVED_001",
    identifier: "/ARCHIVE_2023/OLD_SETUP/QD_MOVED_001",
    type: { code: "QUANTUM_DOT_SAMPLE" },
    space: refSpace(spaceArchive),
    project: refProject(projectNoLeader),
    collection: {
      kind: "COLLECTION",
      permId: "20230109082000003-4503",
      code: "OLD_RUNS",
      identifier: "/ARCHIVE_2023/OLD_SETUP/OLD_RUNS",
    },
    registrationDate: date("2024-04-02T09:00:00Z"),
    modificationDate: date("2024-04-02T09:00:00Z"),
  },
  after: {
    ...objectBase,
    permId: "20240402090000014-5014",
    code: "QD_MOVED_001",
    identifier: "/SPACE_ONE/QD_CHAR_2024/QD_MOVED_001",
    type: { code: "QUANTUM_DOT_SAMPLE" },
    space: refSpace(spaceOne),
    project: refProject(projectQdChar),
    collection: refCollection(collectionBatch001),
    registrationDate: date("2024-04-02T09:00:00Z"),
    modificationDate: date("2024-11-20T15:30:00Z"),
  },
} satisfies { before: ObjectShape; after: ObjectShape };

/** A component in a container: identifier `/…/CONTAINER:CODE`. */
export const componentObject: ObjectShape = {
  ...objectBase,
  permId: "20240305120000016-5016",
  code: "WELL_A1",
  identifier: "/SPACE_ONE/QD_CHAR_2024/PLATE_01:WELL_A1",
  type: { code: "WELL" },
  space: refSpace(spaceOne),
  project: refProject(projectQdChar),
  collection: refCollection(collectionBatch001),
  container: {
    kind: "OBJECT",
    permId: "20240305115500015-5015",
    code: "PLATE_01",
    identifier: "/SPACE_ONE/QD_CHAR_2024/PLATE_01",
  },
  registrationDate: date("2024-03-05T12:00:00Z"),
  modificationDate: date("2024-03-05T12:00:00Z"),
};

/** Created by the ELN: generated code, no NAME in the code. */
export const elnGeneratedObject: ObjectShape = {
  ...objectBase,
  permId: "20240520110000017-5017",
  code: "ENTRY17",
  identifier: "/SPACE_ONE/QD_CHAR_2024/ENTRY17",
  type: { code: "ENTRY" },
  space: refSpace(spaceOne),
  project: refProject(projectQdChar),
  collection: refCollection(collectionBatch001),
  registrationDate: date("2024-05-20T11:00:00Z"),
  modificationDate: date("2024-05-20T11:00:00Z"),
};

/**
 * Relations that were not fetched stay `undefined`; the API sends `null`
 * for both, the adapter decides from its fetch options.
 */
export const objectRelationsNotLoaded: ObjectShape = {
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

export const allObjectShapes: ObjectShape[] = [
  objectInCollection,
  objectWithoutCollection,
  objectInSpaceOnly,
  sharedObject,
  movedObject.after,
  componentObject,
  elnGeneratedObject,
];

const refObject = (o: ObjectShape): EntityRef<"OBJECT"> => ({
  kind: "OBJECT",
  permId: o.permId,
  code: o.code,
  identifier: o.identifier,
});

const datasetBase = {
  kind: "DATASET" as const,
  type: { code: "RAW_DATA" },
  registrator: johnDoe,
  modifier: johnDoe,
  frozen: false,
};

/** Owned by an object in a collection: the server fills both. */
export const datasetOfObjectInCollection: DatasetShape = {
  ...datasetBase,
  permId: "20240116101500001-6101",
  code: "20240116101500001-6101",
  datasetKind: "PHYSICAL",
  collection: refCollection(collectionBatch001),
  object: refObject(objectInCollection),
  registrationDate: date("2024-01-16T10:15:00Z"),
  modificationDate: date("2024-01-16T10:15:00Z"),
};

/** Owned by an object without collection: `collection` is null. */
export const datasetOfObjectOnly: DatasetShape = {
  ...datasetBase,
  permId: "20240302090000002-6102",
  code: "20240302090000002-6102",
  datasetKind: "PHYSICAL",
  collection: null,
  object: refObject(objectWithoutCollection),
  registrationDate: date("2024-03-02T09:00:00Z"),
  modificationDate: date("2024-03-02T09:00:00Z"),
};

/** Owned by a collection only: `object` is null. */
export const datasetOfCollectionOnly: DatasetShape = {
  ...datasetBase,
  permId: "20240117143000003-6103",
  code: "20240117143000003-6103",
  datasetKind: "PHYSICAL",
  type: { code: "PROCESSED_DATA" },
  collection: refCollection(collectionBatch001),
  object: null,
  registrationDate: date("2024-01-17T14:30:00Z"),
  modificationDate: date("2024-01-17T14:30:00Z"),
};

/** A CONTAINER dataset groups other datasets as components. */
export const datasetContainer: DatasetShape = {
  ...datasetBase,
  permId: "20240118090000004-6104",
  code: "20240118090000004-6104",
  datasetKind: "CONTAINER",
  type: { code: "MEASUREMENT_SET" },
  collection: refCollection(collectionBatch001),
  object: null,
  components: [
    {
      kind: "DATASET",
      permId: datasetOfObjectInCollection.permId,
      code: datasetOfObjectInCollection.code,
    },
    {
      kind: "DATASET",
      permId: datasetOfCollectionOnly.permId,
      code: datasetOfCollectionOnly.code,
    },
  ],
  registrationDate: date("2024-01-18T09:00:00Z"),
  modificationDate: date("2024-01-18T09:00:00Z"),
};

/** A LINK dataset points to data stored outside openBIS. */
export const datasetLink: DatasetShape = {
  ...datasetBase,
  permId: "20240119100000005-6105",
  code: "20240119100000005-6105",
  datasetKind: "LINK",
  type: { code: "EXTERNAL_DATA" },
  collection: null,
  object: refObject(objectInCollection),
  registrationDate: date("2024-01-19T10:00:00Z"),
  modificationDate: date("2024-01-19T10:00:00Z"),
};

export const allDatasetShapes: DatasetShape[] = [
  datasetOfObjectInCollection,
  datasetOfObjectOnly,
  datasetOfCollectionOnly,
  datasetContainer,
  datasetLink,
];

/** Role assignments of one user on all three levels. */
export const roleAssignments: RoleAssignmentShape[] = [
  { role: "OBSERVER", level: "INSTANCE" },
  { role: "POWER_USER", level: "SPACE", space: refSpace(spaceOne) },
  { role: "ADMIN", level: "PROJECT", project: refProject(projectQdChar) },
  { role: "DISABLED", level: "SPACE", space: refSpace(spaceArchive) },
];

/** Files of an object in AFS (openBIS 7 only; not in dataset searches). */
export const afsFiles: AfsFileShape[] = [
  {
    ownerPermId: objectInCollection.permId,
    path: "/",
    name: "spectra",
    directory: true,
    lastModified: date("2026-02-13T09:20:00Z"),
  },
  {
    ownerPermId: objectInCollection.permId,
    path: "/spectra",
    name: "pl_595nm.csv",
    directory: false,
    size: 48213,
    lastModified: date("2026-02-13T09:20:00Z"),
  },
  {
    ownerPermId: collectionBatch001.permId,
    path: "/",
    name: "batch_protocol.pdf",
    directory: false,
    size: 1048576,
    lastModified: date("2026-01-30T16:05:00Z"),
  },
];

/** The two supported server lines (decision draft E9). */
export const serverCapabilities = {
  openbis7: {
    majorVersion: 7,
    release: "7.1.0",
    arrayAndJsonTypes: true,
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
    multiValue: false,
    assignmentPatternUnique: false,
    afs: false,
    material: true,
    dollarInternalCodes: true,
  },
} satisfies Record<string, ServerCapabilitiesShape>;
