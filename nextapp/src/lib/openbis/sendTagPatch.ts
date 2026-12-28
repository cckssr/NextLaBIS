import type { TaggableKind, TagPatch } from "@/lib/entities/tags";
import { toPermId } from "./entityRequests";
import { fetchOwnTags } from "./fetchOwnTags";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/** Where a tag lists its entities. */
const TAGGED: Record<TaggableKind, string> = {
  COLLECTION: "experimentIds",
  OBJECT: "sampleIds",
  DATASET: "dataSetIds",
};

/**
 * Changes the tags of the user on an entity, all or nothing.
 *
 * It changes the tags, not the entity: `sendUpdate` would need the right to
 * edit it, and would change its modification date. In return, a tag that does
 * not exist yet has to be created.
 */
export async function sendTagPatch(
  session: OpenbisSession,
  kind: TaggableKind,
  permId: string,
  { add, remove }: TagPatch,
): Promise<void> {
  if (add.length + remove.length === 0) return;

  const own = new Set(
    (await fetchOwnTags(session)).map((tag) => tag.toUpperCase()),
  );
  const exists = (tag: string) => own.has(tag.toUpperCase());
  const id = toPermId(kind, permId);

  const updateTag = (tag: string, action: "Add" | "Remove") =>
    dto("tag.update.TagUpdate", {
      tagId: dto("tag.id.TagCode", { code: tag }),
      [TAGGED[kind]]: dto("common.update.IdListUpdateValue", {
        actions: [
          dto(`common.update.ListUpdateAction${action}`, { items: [id] }),
        ],
      }),
    });
  const creations = add
    .filter((tag) => !exists(tag))
    .map((code) =>
      dto("tag.create.TagCreation", { code, [TAGGED[kind]]: [id] }),
    );
  const updates = [
    ...add.filter(exists).map((tag) => updateTag(tag, "Add")),
    ...remove.filter(exists).map((tag) => updateTag(tag, "Remove")),
  ];

  const operations = [
    ...(creations.length > 0
      ? [dto("tag.create.CreateTagsOperation", { creations })]
      : []),
    ...(updates.length > 0
      ? [dto("tag.update.UpdateTagsOperation", { updates })]
      : []),
  ];
  if (operations.length > 0)
    await callOpenbis(session, "executeOperations", [
      operations,
      dto("operation.SynchronousOperationExecutionOptions"),
    ]);
}
