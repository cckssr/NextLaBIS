import type { EntitySaveResult } from "@/lib/entities/entityPatch";
import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisFile,
  OpenbisObject,
  OpenbisObjectDetail,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";
import type { RawPropertyValues } from "@/lib/properties/model";

/** Everything the page of one object shows. */
export interface ObjectOverview extends PropertiesOverview {
  object: OpenbisObjectDetail;
  /** The related objects as lists show them; `object` has only references. */
  parents: WithName<OpenbisObject>[];
  children: WithName<OpenbisObject>[];
  container: WithName<OpenbisObject> | null;
  components: WithName<OpenbisObject>[];
  datasets: WithName<OpenbisDataset>[];
  /**
   * Files stored directly on the object, without folders; `null` if the
   * server has no such files (`ServerCapabilities.afs`).
   */
  files: OpenbisFile[] | null;
}

/**
 * Where a new object can be. Choosing a collection also decides the project
 * and the space.
 */
export type ObjectPlace = WithName<
  Pick<
    OpenbisProject | OpenbisCollection,
    "kind" | "permId" | "code" | "identifier"
  >
>;

/** An object type to choose from. */
export interface ObjectTypeOption {
  code: string;
  description?: string;
  /** Its properties, so that the search finds the type by them. */
  properties: { code: string; label: string }[];
  /** How many objects of this type the chosen place has. */
  usedInPlace: number;
  /** The collection names it as its type (`DEFAULT_OBJECT_TYPE` of the ELN). */
  isDefault: boolean;
}

/** What the user chooses the type of a new object from. */
export interface ObjectTypeChoice {
  /** `null` if the place is chosen later. */
  place: ObjectPlace | null;
  types: ObjectTypeOption[];
}

/** Everything the form for a new object needs. */
export interface NewObject extends PropertiesOverview {
  type: { code: string; description?: string; generatedCodePrefix: string };
  /** Values to start with: those of `source`, or none. */
  properties: RawPropertyValues;
  /** Places the object can be in. */
  places: ObjectPlace[];
  /** Chosen at the start. */
  place: ObjectPlace | null;
  /** The object that is duplicated. */
  source: WithName<Pick<OpenbisObject, "permId" | "code">> | null;
}

/** A new object as the user entered it. */
export interface ObjectCreation {
  typeCode: string;
  /** permId of a project or a collection. */
  placeId: string;
  /** Without one, openBIS generates it. */
  code?: string;
  properties: RawPropertyValues;
}

/** The new object, or why openBIS refused it. */
export type ObjectCreationResult =
  | { ok: true; permId: string; code: string }
  | Extract<EntitySaveResult, { ok: false }>;

/** Creates one object. */
export type CreateObject = (
  creation: ObjectCreation,
) => Promise<ObjectCreationResult>;
