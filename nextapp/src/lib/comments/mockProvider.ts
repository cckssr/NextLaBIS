// Mock data provider for comments; used without an openBIS server

import { commonUsers } from "@/lib/mocks/commonUsers";
import { changedCommentLogs } from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
} from "@/lib/mocks/mockEntities";
import { getMockProperties } from "@/lib/mocks/mockEntityProperties";
import { isCommentLog } from "@/lib/properties/form/propertyAccess";
import { appendComment, COMMENT_LOG_UNREADABLE } from "./commentLog";
import type { AddCommentResult, CommentableKind } from "./model";

/** Keeps the comment until the server restarts, see `addComment`. */
export function addCommentMock(
  kind: CommentableKind,
  permId: string,
  text: string,
): AddCommentResult {
  const entity = [
    ...getMockCollections(),
    ...getMockObjects(),
    ...getMockDatasets(),
  ].find((e) => e.kind === kind && e.permId === permId);
  if (!entity) return { ok: false, error: "This no longer exists." };
  if (entity.frozen)
    return {
      ok: false,
      error: `Not possible, because ${entity.code} is frozen.`,
    };

  const { assignments, properties } = getMockProperties(entity);
  const code = assignments.find(isCommentLog)?.propertyType.code;
  if (code === undefined)
    return { ok: false, error: "This type has no comments." };
  const log = appendComment(properties[code], {
    date: new Date(),
    userId: commonUsers.johnDoe.userId,
    text,
  });
  if (log === null) return { ok: false, error: COMMENT_LOG_UNREADABLE };
  changedCommentLogs.set(permId, log);
  return { ok: true, modificationDate: entity.modificationDate.getTime() };
}
