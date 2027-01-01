import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { DeletedEntity, TrashEntry, TrashKind } from "@/lib/trash/trash";
import { getSpaceCode, TRASH_KINDS } from "@/lib/trash/trash";
import type { DeletedObjectDto, DeletionDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchOwnRoles, type OwnRole } from "./fetchSpaceRoles";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

const KINDS: Record<DeletedObjectDto["entityKind"], TrashKind> = {
  EXPERIMENT: "COLLECTION",
  SAMPLE: "OBJECT",
  DATA_SET: "DATASET",
};

/** Loads all deletions the user may see, in the order they were made. */
export async function fetchDeletions(session: OpenbisSession) {
  const result = await callOpenbis<SearchResultDto<DeletionDto>>(
    session,
    "searchDeletions",
    [
      dto("deletion.search.DeletionSearchCriteria"),
      dto("deletion.fetchoptions.DeletionFetchOptions", {
        deletedObjects: dto("deletion.fetchoptions.DeletedObjectFetchOptions"),
      }),
    ],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => {
    const deletion = reader.read(ref);
    return {
      ...deletion,
      id: String(reader.read(deletion.id).techId),
      deletedObjects: deletion.deletedObjects.map((object) => {
        const { id, ...rest } = reader.read(object);
        return { ...rest, permId: reader.read(id).permId };
      }),
    };
  });
}

/**
 * Whether openBIS would delete these for good. Nobody knows the space of a
 * dataset, so any administrator gets the offer, and openBIS decides.
 */
function canDelete(own: readonly OwnRole[], deleted: readonly DeletedEntity[]) {
  const admin = own.filter(({ role }) => role === "ADMIN");
  if (admin.some(({ roleLevel }) => roleLevel === "INSTANCE")) return true;
  return deleted.every((entity) => {
    if (entity.kind === "DATASET") return admin.length > 0;
    const space = getSpaceCode(entity);
    return space !== null && admin.some((role) => role.spaceCode === space);
  });
}

/** Loads the trash, the latest deletion first. */
export async function fetchTrash(
  session: OpenbisSession,
): Promise<TrashEntry[]> {
  const [deletions, own] = await Promise.all([
    fetchDeletions(session).catch((error: unknown) => {
      // An observer may not even ask, but cannot have deleted anything either.
      if (error instanceof OpenbisError && error.category === "permission")
        return [];
      throw error;
    }),
    fetchOwnRoles(session),
  ]);
  return deletions
    .map((deletion): TrashEntry => {
      const deleted = deletion.deletedObjects.map(
        ({ entityKind, permId, identifier, entityTypeCode }) => ({
          kind: KINDS[entityKind],
          permId: permId as OpenbisPermId,
          identifier: identifier ?? permId,
          typeCode: entityTypeCode,
        }),
      );
      const totals = {
        COLLECTION: deletion.totalExperimentsCount,
        OBJECT: deletion.totalSamplesCount,
        DATASET: deletion.totalDataSetsCount,
      };
      return {
        id: deletion.id,
        reason: deletion.reason ?? "",
        date: new Date(deletion.deletionDate),
        deleted,
        contents: Object.fromEntries(
          TRASH_KINDS.map((kind) => [
            kind,
            totals[kind] - deleted.filter((e) => e.kind === kind).length,
          ]),
        ) as TrashEntry["contents"],
        canDeleteForGood: canDelete(own, deleted),
      };
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}
