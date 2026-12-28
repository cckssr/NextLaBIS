import type {
  OpenbisEntity,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";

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

/** Locks what can be added to an entity, or removed from it. */
export type FreezeFlag = keyof typeof LOCKED_BY_FLAG;

/** What a flag locks, e.g. `datasets`. */
export const lockedBy = (flag: FreezeFlag): string => LOCKED_BY_FLAG[flag];

/** The flags each kind of entity has. */
export const FREEZE_FLAGS: Record<OpenbisEntityKind, readonly FreezeFlag[]> = {
  SPACE: ["frozenForProjects", "frozenForObjects"],
  PROJECT: ["frozenForCollections", "frozenForObjects"],
  COLLECTION: ["frozenForObjects", "frozenForDatasets"],
  OBJECT: [
    "frozenForDatasets",
    "frozenForParents",
    "frozenForChildren",
    "frozenForComponents",
  ],
  DATASET: [
    "frozenForParents",
    "frozenForChildren",
    "frozenForContainers",
    "frozenForComponents",
  ],
};

/** The flags that are not set yet; openBIS can add them later. */
export function getOpenFlags(entity: OpenbisEntity): FreezeFlag[] {
  const flags: Partial<Record<FreezeFlag, boolean>> = entity;
  return FREEZE_FLAGS[entity.kind].filter((flag) => !flags[flag]);
}

/** Freezes only the files of an entity; everything else stays editable. */
export const ONLY_FILES = "FILES";

/** The entity itself with these flags, or only its files. */
export type FreezeScope = readonly FreezeFlag[] | typeof ONLY_FILES;

/** Whether its files can be frozen; `false` if the server has no such files. */
export const canFilesBeFrozen = (entity: OpenbisEntity): boolean =>
  "frozenForFiles" in entity && entity.frozenForFiles === false;

/** Only these kinds have files of their own that can be locked. */
export const hasFreezableFiles = (kind: OpenbisEntityKind): boolean =>
  kind === "COLLECTION" || kind === "OBJECT";

/** Whether there is anything left to freeze. */
export const canBeFrozen = (entity: OpenbisEntity): boolean =>
  !entity.frozen || getOpenFlags(entity).length > 0;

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
  const flags: Partial<Record<FreezeFlag, boolean>> = entity;
  const locked = (Object.keys(LOCKED_BY_FLAG) as FreezeFlag[])
    .filter((flag) => flags[flag])
    .map(lockedBy);
  const hasLockedFiles = "frozenForFiles" in entity && entity.frozenForFiles;
  if (!entity.frozen && locked.length === 0 && !hasLockedFiles) return null;

  const sentences = [];
  if (entity.frozen) sentences.push("Cannot be edited or deleted.");
  if (locked.length > 0)
    sentences.push(`Cannot add or remove ${locked.join(", ")}.`);
  if (hasLockedFiles)
    sentences.push("Cannot add, change, or remove its files.");
  return {
    label: entity.frozen ? "Frozen" : "Partly frozen",
    description: sentences.join(" "),
  };
}
