/** What the page of the trash shows, and what can be done there. */
import type { ActionFailure } from "@/lib/entities/entityActions";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";
import { formatCount } from "@/lib/utils/pluralize";

/** openBIS deletes projects and spaces at once. */
export type TrashKind = Extract<
  OpenbisEntityKind,
  "COLLECTION" | "OBJECT" | "DATASET"
>;

export const TRASH_KINDS: readonly TrashKind[] = [
  "COLLECTION",
  "OBJECT",
  "DATASET",
];

export const isTrashKind = (kind: OpenbisEntityKind): kind is TrashKind =>
  TRASH_KINDS.some((trashKind) => trashKind === kind);

/** An entity that somebody deleted, not one that went along. */
export interface DeletedEntity {
  kind: TrashKind;
  permId: OpenbisPermId;
  /** Only the code for a dataset: openBIS does not say where it was. */
  identifier: string;
  typeCode: string;
}

/** One deletion. It can be restored or deleted for good only as a whole. */
export interface TrashEntry {
  id: string;
  /** Can be empty. */
  reason: string;
  date: Date;
  deleted: DeletedEntity[];
  /** How many entities of each kind went along. openBIS does not name them. */
  contents: Record<TrashKind, number>;
  /** Only an administrator may, also of their own deletions. */
  canDeleteForGood: boolean;
}

/** `/LAB/PROJECT/SAMPLE_1` → `SAMPLE_1` */
export const getCode = ({ identifier }: Pick<DeletedEntity, "identifier">) =>
  identifier.slice(identifier.lastIndexOf("/") + 1);

/** `/LAB/PROJECT/SAMPLE_1` → `/LAB/PROJECT`; empty if nobody knows. */
export const getPlace = ({ identifier }: Pick<DeletedEntity, "identifier">) =>
  identifier.slice(0, Math.max(0, identifier.lastIndexOf("/")));

/** `null` for a shared object, and for a dataset, whose space nobody knows. */
export const getSpaceCode = (
  entity: Pick<DeletedEntity, "identifier">,
): string | null => getPlace(entity).split("/")[1] ?? null;

/** Codes of all spaces the entries are from, in alphabetical order. */
export const getSpaceCodes = (entries: readonly TrashEntry[]): string[] =>
  [
    ...new Set(
      entries.flatMap(({ deleted }) =>
        deleted.flatMap((entity) => getSpaceCode(entity) ?? []),
      ),
    ),
  ].sort();

/** `SAMPLE_1`, or `SAMPLE_1 and 2 more` */
export function getEntryName({ deleted }: TrashEntry): string {
  const [first, ...others] = deleted;
  if (!first) return "Unknown";
  return others.length > 0
    ? `${getCode(first)} and ${others.length} more`
    : getCode(first);
}

/** `3 objects, 1 dataset`; empty if nothing went along. */
export const describeContents = ({
  contents,
}: Pick<TrashEntry, "contents">): string =>
  TRASH_KINDS.filter((kind) => contents[kind] > 0)
    .map((kind) =>
      formatCount(contents[kind], ENTITY_KIND_LABELS[kind].toLowerCase()),
    )
    .join(", ");

export interface TrashFilter {
  /** Words from identifiers, types, or the reason; all of them have to occur. */
  text: string;
  space: string | null;
  kind: string | null;
}

/** An entry stays if one of its deleted entities has the space and the kind. */
export function filterTrash(
  entries: readonly TrashEntry[],
  { text, space, kind }: TrashFilter,
): TrashEntry[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(({ deleted, reason }) => {
    const entryText = [
      reason,
      ...deleted.map(({ identifier, typeCode }) => `${identifier} ${typeCode}`),
    ]
      .join(" ")
      .toLowerCase();
    return (
      deleted.some(
        (entity) =>
          (!space || getSpaceCode(entity) === space) &&
          (!kind || entity.kind === kind),
      ) && words.every((word) => entryText.includes(word))
    );
  });
}

/**
 * `blockedBy` has the ids of other deletions that belong to these, and have to
 * be deleted before or together with them.
 */
export type FinalDeletionResult =
  { ok: true } | (ActionFailure & { blockedBy?: string[] });

/** Deletes what some deletions moved to the trash for good: all or nothing. */
export type DeleteForGood = (
  ...deletionIds: string[]
) => Promise<FinalDeletionResult>;
