import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

/** The kind of an entity as shown to users. */
export const ENTITY_KIND_LABELS: Record<OpenbisEntityKind, string> = {
  SPACE: "Space",
  PROJECT: "Project",
  COLLECTION: "Collection",
  OBJECT: "Object",
  DATASET: "Dataset",
};
