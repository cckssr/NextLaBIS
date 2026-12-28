import type { RawPropertyValues } from "@/lib/properties/model";

/**
 * Entities of openBIS, as pages and components see them. One model for
 * openBIS 7 and 20.10; the API adapter translates both into it.
 *
 * - Relations are references by permId. The identifier is a path that changes
 *   when an entity moves, so it is only shown, never used as a key.
 * - `undefined` means not loaded, `null` means does not exist. The API sends
 *   `null` for both; the adapter decides from its fetch options.
 * - Only fields the API has: objects, collections and datasets have no
 *   description (it is a property, if their type has one).
 */
export type OpenbisEntityKind =
  | "SPACE"
  | "PROJECT"
  | "COLLECTION" // old: experiment
  | "OBJECT" // old: sample
  | "DATASET";

/**
 * openBIS timestamp-based permId, used by all entities except spaces.
 * Format: YYYYMMDDHHMMSSmmm-#
 * Example: 20241119170647917-13437
 */
export const OPENBIS_TIMESTAMP_PERMID_REGEX = /^\d{17}-\d+$/;

/** Stable key of an entity: a timestamp permId, for spaces the space code. */
export type OpenbisPermId = string & { readonly __brand: "OpenbisPermId" };

/** A related entity: link by permId, show code or identifier. */
export interface EntityRef<K extends OpenbisEntityKind = OpenbisEntityKind> {
  kind: K;
  permId: OpenbisPermId;
  code: string;
  /** e.g. /SPACE/PROJECT/CODE; changes on move. Spaces and datasets: none. */
  identifier?: string;
}

/** `undefined`: not loaded. `null`: does not exist. A value: exists. */
export type Rel<T> = T | null | undefined;

/** Type of a collection, object or dataset. */
export interface EntityTypeRef {
  code: string;
  description?: string;
}

/** A user, as far as entities show one. */
export interface PersonRef {
  /** Login name. */
  userId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface OpenbisEntityBase {
  kind: OpenbisEntityKind;
  permId: OpenbisPermId;
  code: string;
  registrationDate: Date;
  modificationDate: Date;
  registrator?: PersonRef;
  modifier?: PersonRef;
  frozen: boolean;
}

/** The permId of a space is its code; the API has no modifier for spaces. */
export interface OpenbisSpace extends Omit<OpenbisEntityBase, "modifier"> {
  kind: "SPACE";
  description?: string;
  frozenForProjects: boolean;
  frozenForObjects: boolean;
}

export interface OpenbisProject extends OpenbisEntityBase {
  kind: "PROJECT";
  identifier: string;
  description?: string;
  space: Rel<EntityRef<"SPACE">>;
  leader?: PersonRef | null;
  frozenForCollections: boolean;
  frozenForObjects: boolean;
}

export interface OpenbisCollection extends OpenbisEntityBase {
  kind: "COLLECTION";
  identifier: string;
  type: EntityTypeRef;
  project: Rel<EntityRef<"PROJECT">>;
  tags?: string[];
  frozenForObjects: boolean;
  frozenForDatasets: boolean;
  /**
   * Its own files are locked, not those of its datasets. Always so if it is
   * frozen. Missing if the server has no such files (`ServerCapabilities.afs`).
   */
  frozenForFiles?: boolean;
}

export interface OpenbisObject extends OpenbisEntityBase {
  kind: "OBJECT";
  identifier: string;
  type: EntityTypeRef;
  /** `null`: a shared object, visible in all spaces. */
  space: Rel<EntityRef<"SPACE">>;
  project: Rel<EntityRef<"PROJECT">>;
  collection: Rel<EntityRef<"COLLECTION">>;
  parents?: EntityRef<"OBJECT">[];
  children?: EntityRef<"OBJECT">[];
  container?: Rel<EntityRef<"OBJECT">>;
  components?: EntityRef<"OBJECT">[];
  tags?: string[];
  frozenForParents: boolean;
  frozenForChildren: boolean;
  frozenForComponents: boolean;
  frozenForDatasets: boolean;
  /**
   * Its own files are locked, not those of its datasets. Always so if it is
   * frozen. Missing if the server has no such files (`ServerCapabilities.afs`).
   */
  frozenForFiles?: boolean;
}

/**
 * `PHYSICAL`: files in a data store. `CONTAINER`: groups other datasets.
 * `LINK`: data outside openBIS.
 */
export type OpenbisDatasetKind = "PHYSICAL" | "CONTAINER" | "LINK";

export interface OpenbisDataset extends OpenbisEntityBase {
  kind: "DATASET";
  datasetKind: OpenbisDatasetKind;
  type: EntityTypeRef;
  /** A dataset belongs to a collection, an object or both, never to none. */
  collection: Rel<EntityRef<"COLLECTION">>;
  object: Rel<EntityRef<"OBJECT">>;
  parents?: EntityRef<"DATASET">[];
  children?: EntityRef<"DATASET">[];
  containers?: EntityRef<"DATASET">[];
  components?: EntityRef<"DATASET">[];
  dataStoreCode?: string;
  dataProducer?: string;
  dataProductionDate?: Date;
  accessDate?: Date;
  /** false: derived from other data. */
  measured: boolean;
  postRegistered: boolean;
  tags?: string[];
  frozenForParents: boolean;
  frozenForChildren: boolean;
  frozenForComponents: boolean;
  frozenForContainers: boolean;
}

/** Any entity; `kind` tells which one. */
export type OpenbisEntity =
  | OpenbisSpace
  | OpenbisProject
  | OpenbisCollection
  | OpenbisObject
  | OpenbisDataset;

/**
 * Property values of an entity. The API only returns them when they are
 * requested (`withProperties`), so they are not part of the base types that
 * lists and tables use. Spaces and projects have no properties in openBIS.
 */
export interface WithProperties {
  properties: RawPropertyValues;
}

/** Entities loaded with their property values, e.g. for a detail page. */
export type OpenbisCollectionDetail = OpenbisCollection & WithProperties;
export type OpenbisObjectDetail = OpenbisObject & WithProperties;
export type OpenbisDatasetDetail = OpenbisDataset & WithProperties;

/** `ETL_SERVER` and `DISABLED` are technical roles. */
export type OpenbisRole =
  "ADMIN" | "POWER_USER" | "USER" | "OBSERVER" | "ETL_SERVER" | "DISABLED";

export type OpenbisRoleLevel = "INSTANCE" | "SPACE" | "PROJECT";

/** A role of a user and what it applies to. */
export interface OpenbisRoleAssignment {
  role: OpenbisRole;
  level: OpenbisRoleLevel;
  /** Set for level `SPACE`. */
  space?: EntityRef<"SPACE">;
  /** Set for level `PROJECT`. */
  project?: EntityRef<"PROJECT">;
}

/**
 * A file or folder. Its owner is an object or collection (AFS, openBIS 7) or
 * a dataset (data store server).
 */
export interface OpenbisFile {
  ownerPermId: OpenbisPermId;
  /** Full path within the owner, e.g. `/spectra/pl_595nm.csv`. */
  path: string;
  name: string;
  directory: boolean;
  size?: number;
  lastModified?: Date;
}
