/**
 * Entity shapes as the openBIS API returns them, in the structure of the
 * model draft from the API spike report (relations by permId, three load
 * states, typed references). The current `OpenBISModel.ts` cannot express
 * these cases yet; the model rework replaces these types with its own and
 * keeps the data in `entityShapeCases.ts`.
 */

/** A reference to another entity: linked by permId, identifier only shown. */
export interface EntityRef<K extends string = string> {
  kind: K;
  permId: string;
  code: string;
  /** e.g. /SPACE/PROJECT/CODE; changes when the entity moves. Spaces: none. */
  identifier?: string;
}

/** `undefined`: not loaded. `null`: does not exist. A value: exists. */
export type Rel<T> = T | null | undefined;

export interface EntityTypeRef {
  code: string;
}

export interface PersonRef {
  userId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

interface EntityBase {
  permId: string;
  code: string;
  registrationDate: Date;
  modificationDate: Date;
  registrator?: PersonRef;
  modifier?: PersonRef;
  frozen: boolean;
}

export interface SpaceShape extends EntityBase {
  kind: "SPACE";
  description?: string;
}

export interface ProjectShape extends EntityBase {
  kind: "PROJECT";
  identifier: string;
  description?: string;
  space: Rel<EntityRef<"SPACE">>;
  leader?: PersonRef | null;
}

export interface CollectionShape extends EntityBase {
  kind: "COLLECTION";
  identifier: string;
  type: EntityTypeRef;
  project: Rel<EntityRef<"PROJECT">>;
}

export interface ObjectShape extends EntityBase {
  kind: "OBJECT";
  identifier: string;
  type: EntityTypeRef;
  /** `null`: a shared object, without space. */
  space: Rel<EntityRef<"SPACE">>;
  project: Rel<EntityRef<"PROJECT">>;
  collection: Rel<EntityRef<"COLLECTION">>;
  parents?: EntityRef<"OBJECT">[];
  children?: EntityRef<"OBJECT">[];
  container?: Rel<EntityRef<"OBJECT">>;
  components?: EntityRef<"OBJECT">[];
}

export type DatasetKind = "PHYSICAL" | "CONTAINER" | "LINK";

export interface DatasetShape extends EntityBase {
  kind: "DATASET";
  datasetKind: DatasetKind;
  type: EntityTypeRef;
  /** At least one of `collection` and `object` is set. */
  collection: Rel<EntityRef<"COLLECTION">>;
  object: Rel<EntityRef<"OBJECT">>;
  containers?: EntityRef<"DATASET">[];
  components?: EntityRef<"DATASET">[];
}

export type RoleShape =
  | "ADMIN"
  | "POWER_USER"
  | "USER"
  | "OBSERVER"
  | "ETL_SERVER"
  | "DISABLED";

export interface RoleAssignmentShape {
  role: RoleShape;
  level: "INSTANCE" | "SPACE" | "PROJECT";
  space?: EntityRef<"SPACE">;
  project?: EntityRef<"PROJECT">;
}

/** A file of an object or collection in AFS (openBIS 7 only). */
export interface AfsFileShape {
  ownerPermId: string;
  path: string;
  name: string;
  directory: boolean;
  size?: number;
  lastModified?: Date;
}

/** What a server can do; decides which features the UI offers. */
export interface ServerCapabilitiesShape {
  majorVersion: 3 | 7;
  release: string;
  arrayAndJsonTypes: boolean;
  multiValue: boolean;
  assignmentPatternUnique: boolean;
  afs: boolean;
  material: boolean;
  /** Internal ELN codes carry a `$` prefix (`$NAME`). */
  dollarInternalCodes: boolean;
}
