/** What the pages for new entities show and send, for every kind of entity. */
import type { EntitySaveResult } from "@/lib/entities/entityPatch";
import type { PropertiesOverview, WithName } from "@/lib/entities/model";
import type {
  OpenbisEntityBase,
  OpenbisObject,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";
import type { RawPropertyValues } from "@/lib/properties/model";

/** Kinds of entities that can be created in a place. A space has none. */
export type CreatableKind = "PROJECT" | "COLLECTION" | "OBJECT";

/** Those with a type, which decides their properties. */
export type TypedCreatableKind = Exclude<CreatableKind, "PROJECT">;

/** Kinds with a type. Datasets have no code of their own, but need files. */
export type TypedEntityKind = TypedCreatableKind | "DATASET";

/** Where a new entity can be. The levels above follow from it. */
export type EntityPlace = WithName<
  Pick<OpenbisEntityBase, "permId" | "code"> & {
    /** Only a dataset can be in an object. */
    kind: "SPACE" | "PROJECT" | "COLLECTION" | "OBJECT";
    /** Path that tells equal codes apart; `null` for a space. */
    identifier: string | null;
  }
>;

/** A type to choose from. */
export interface EntityTypeOption {
  code: string;
  description?: string;
  /** Its properties, so that the search finds the type by them. */
  properties: { code: string; label: string }[];
  /** How many entities of this type the chosen place has. */
  usedInPlace: number;
  /** The place is meant for this type. */
  isDefault: boolean;
}

/** An object as links show it. */
export type NamedObject = WithName<Pick<OpenbisObject, "permId" | "code">>;

/** What the user chooses the type of a new entity from. */
export interface EntityTypeChoice {
  kind: TypedEntityKind;
  /** `null` if the place is chosen later. */
  place: EntityPlace | null;
  types: EntityTypeOption[];
  /** The object the new one is made from. */
  parent?: NamedObject | null;
}

/** Everything the form for a new object, collection, or dataset needs. */
export interface NewEntity extends PropertiesOverview {
  kind: TypedEntityKind;
  type: {
    code: string;
    description?: string;
    /**
     * Start of the codes openBIS generates for an object type. For collections
     * it depends on the project, see `collectionCodePrefix`.
     */
    generatedCodePrefix?: string;
  };
  /** Values to start with: those of `source`, or none. */
  properties: RawPropertyValues;
  /** Places the entity can be in. */
  places: EntityPlace[];
  /** Chosen at the start. */
  place: EntityPlace | null;
  /** The object that is duplicated. */
  source: NamedObject | null;
  /** The object the new one is made from; also one of `parents`. */
  parent?: NamedObject | null;
  /** A new object starts with them: those of `source`, or `parent`. */
  parents?: WithName<OpenbisObject>[];
}

/** A new object or collection as the user entered it. */
export interface EntityCreation {
  typeCode: string;
  /** The place (`toPlaceId`): a project, for objects also a collection. */
  placeId: string;
  /** Without one, openBIS generates it. */
  code?: string;
  properties: RawPropertyValues;
  /** permIds of the objects a new object is linked to. */
  parents?: string[];
  children?: string[];
}

/** The new entity, or why openBIS refused it. */
export type EntityCreationResult =
  | { ok: true; permId: OpenbisPermId; code: string }
  | Extract<EntitySaveResult, { ok: false }>;

/** Creates one object or collection. */
export type CreateEntity = (
  creation: EntityCreation,
) => Promise<EntityCreationResult>;
