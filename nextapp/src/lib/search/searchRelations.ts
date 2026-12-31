/** Filters for the entities next to a result, e.g. for the parents of an object. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";

export type RelationId = "parent" | "child" | "object";

export interface Relation {
  /** Starts the ids of its filters, e.g. `parent.type`. */
  id: RelationId;
  label: string;
  /** Of the entities next to the result. */
  kind: Extract<TypedKind, "OBJECT" | "DATASET">;
}

/** Kinds that are not here have no such entities. */
const RELATIONS: Partial<Record<OpenbisEntityKind, readonly Relation[]>> = {
  OBJECT: [
    { id: "parent", label: "Parent", kind: "OBJECT" },
    { id: "child", label: "Child", kind: "OBJECT" },
  ],
  DATASET: [
    { id: "object", label: "Object", kind: "OBJECT" },
    { id: "parent", label: "Parent", kind: "DATASET" },
    { id: "child", label: "Child", kind: "DATASET" },
  ],
};

export const relationsOf = (kind: OpenbisEntityKind | null) =>
  (kind && RELATIONS[kind]) ?? [];

/** The part of an id that names the relation, with its dot; empty without one. */
export const relationPrefix = (id: string) =>
  /^(?:parent|child|object)\./.exec(id)?.[0] ?? "";
