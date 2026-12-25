import type { OpenbisEntity } from "@/lib/model/OpenBISModel";

/** What each `frozenFor…` flag locks, in the order it is listed. */
const LOCKED_BY_FLAG = {
  frozenForProjects: "projects",
  frozenForCollections: "collections",
  frozenForObjects: "objects",
  frozenForDatasets: "datasets",
  frozenForParents: "parents",
  frozenForChildren: "children",
  frozenForContainers: "containers",
  frozenForComponents: "components",
} as const;

export interface FreezeState {
  label: string;
  description: string;
}

/**
 * What openBIS has locked on this entity, or `null` if nothing. `frozen` and
 * the `frozenFor…` flags are independent: an entity can be editable but accept
 * no new datasets.
 */
export function getFreezeState(entity: OpenbisEntity): FreezeState | null {
  const flags: Partial<Record<keyof typeof LOCKED_BY_FLAG, boolean>> = entity;
  const locked = (
    Object.keys(LOCKED_BY_FLAG) as (keyof typeof LOCKED_BY_FLAG)[]
  )
    .filter((flag) => flags[flag])
    .map((flag) => LOCKED_BY_FLAG[flag]);
  if (!entity.frozen && locked.length === 0) return null;

  const sentences = [];
  if (entity.frozen) sentences.push("Cannot be edited or deleted.");
  if (locked.length > 0)
    sentences.push(`Cannot add or remove ${locked.join(", ")}.`);
  return {
    label: entity.frozen ? "Frozen" : "Partly frozen",
    description: sentences.join(" "),
  };
}
