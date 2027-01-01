/**
 * Builders for mock entities. They fill what follows from the parent
 * (identifier, references) and the defaults of a new entity (nothing frozen),
 * so a mock only states what is special about it.
 */
import type {
  EntityRef,
  OpenbisCollection,
  OpenbisDataset,
  OpenbisEntityKind,
  OpenbisObject,
  OpenbisPermId,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";

/** Marks a text as permId. */
export const permId = (id: string) => id as OpenbisPermId;

/** The reference other entities hold to this one. */
export function refTo<K extends OpenbisEntityKind>(entity: {
  kind: K;
  permId: OpenbisPermId;
  code: string;
  identifier?: string;
}): EntityRef<K> {
  const { kind, code, identifier } = entity;
  const ref: EntityRef<K> = { kind, permId: entity.permId, code };
  return identifier === undefined ? ref : { ...ref, identifier };
}

/** `T` with the fields `K` optional, because the builder fills them. */
type Filled<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

type SpaceDefaults =
  "kind" | "permId" | "frozen" | "frozenForProjects" | "frozenForObjects";

export function mockSpace(
  fields: Filled<OpenbisSpace, SpaceDefaults>,
): OpenbisSpace {
  return {
    kind: "SPACE",
    permId: permId(fields.code),
    frozen: false,
    frozenForProjects: false,
    frozenForObjects: false,
    ...fields,
  };
}

type ProjectDefaults =
  | "kind"
  | "identifier"
  | "space"
  | "frozen"
  | "frozenForCollections"
  | "frozenForObjects";

/** `Extra` holds fields a list adds, such as counts. */
export function mockProject<Extra extends object>(
  space: OpenbisSpace,
  fields: Filled<OpenbisProject, ProjectDefaults> & Extra,
): OpenbisProject & Extra {
  return {
    kind: "PROJECT",
    identifier: `/${space.code}/${fields.code}`,
    space: refTo(space),
    frozen: false,
    frozenForCollections: false,
    frozenForObjects: false,
    ...fields,
  };
}

type CollectionDefaults =
  | "kind"
  | "identifier"
  | "project"
  | "frozen"
  | "frozenForObjects"
  | "frozenForDatasets";

export function mockCollection<Extra extends object>(
  project: OpenbisProject,
  fields: Filled<OpenbisCollection, CollectionDefaults> & Extra,
): OpenbisCollection & Extra {
  return {
    kind: "COLLECTION",
    identifier: `${project.identifier}/${fields.code}`,
    project: refTo(project),
    frozen: false,
    frozenForObjects: false,
    frozenForDatasets: false,
    frozenForFiles: fields.frozen ?? false,
    ...fields,
  };
}

/** Where an object is; at most one of them, the rest follows from it. */
type ObjectPlace = {
  space?: OpenbisSpace;
  project?: OpenbisProject;
  collection?: OpenbisCollection;
};

type ObjectDefaults =
  | "kind"
  | "identifier"
  | "space"
  | "project"
  | "collection"
  | "frozen"
  | "frozenForParents"
  | "frozenForChildren"
  | "frozenForComponents"
  | "frozenForDatasets";

/** The space of a project or object, read from its identifier. */
function spaceRefOf(identifier: string): EntityRef<"SPACE"> {
  const code = identifier.split("/")[1];
  return { kind: "SPACE", permId: permId(code), code };
}

/** What follows from the place of an object. */
export function objectPlaceFields(
  { space, project, collection }: ObjectPlace,
  code: string,
): Pick<OpenbisObject, "identifier" | "space" | "project" | "collection"> {
  const projectRef = collection?.project ?? (project ? refTo(project) : null);
  const parentPath =
    projectRef?.identifier ?? (space ? `/${space.code}` : undefined) ?? "";
  return {
    // The collection is not part of the identifier of an object.
    identifier: `${parentPath}/${code}`,
    space: parentPath ? spaceRefOf(parentPath) : null,
    project: projectRef,
    collection: collection ? refTo(collection) : null,
  };
}

/** An object in a collection, a project, a space, or shared (no place). */
export function mockObject(
  place: ObjectPlace,
  fields: Filled<OpenbisObject, ObjectDefaults>,
): OpenbisObject {
  return {
    kind: "OBJECT",
    ...objectPlaceFields(place, fields.code),
    frozen: false,
    frozenForParents: false,
    frozenForChildren: false,
    frozenForComponents: false,
    frozenForDatasets: false,
    frozenForFiles: fields.frozen ?? false,
    ...fields,
  };
}

type DatasetDefaults =
  | "kind"
  | "code"
  | "datasetKind"
  | "collection"
  | "object"
  | "modificationDate"
  | "measured"
  | "postRegistered"
  | "frozen"
  | "frozenForParents"
  | "frozenForChildren"
  | "frozenForComponents"
  | "frozenForContainers";

/**
 * A dataset of an object or a collection. For an object in a collection, the
 * server fills both. The code of a dataset is its permId.
 */
export function mockDataset(
  owner: OpenbisObject | OpenbisCollection,
  fields: Filled<OpenbisDataset, DatasetDefaults>,
): OpenbisDataset {
  return {
    kind: "DATASET",
    code: fields.permId,
    datasetKind: "PHYSICAL",
    collection: owner.kind === "OBJECT" ? owner.collection : refTo(owner),
    object: owner.kind === "OBJECT" ? refTo(owner) : null,
    modificationDate: fields.registrationDate,
    measured: true,
    postRegistered: true,
    frozen: false,
    frozenForParents: false,
    frozenForChildren: false,
    frozenForComponents: false,
    frozenForContainers: false,
    ...fields,
  };
}
