import {
  appendComment,
  COMMENT_LOG_UNREADABLE,
} from "@/lib/comments/commentLog";
import type { AddCommentResult, CommentableKind } from "@/lib/comments/model";
import { isCommentLog } from "@/lib/properties/form/propertyAccess";
import type { ExperimentDto } from "./dto";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";
import { fetchSessionUser } from "./session";
import { fetchStoredValues, updateEntity } from "./updateEntity";

/** How often others may add a comment at the same moment. */
const MAX_ATTEMPTS = 5;

async function fetchModificationDate(
  session: OpenbisSession,
  kind: CommentableKind,
  permId: string,
): Promise<number> {
  const { get, editedValues } = ENTITY_REQUESTS[kind];
  const result = await callOpenbis<Record<string, ExperimentDto>>(
    session,
    get,
    [[toPermId(kind, permId)], editedValues],
  );
  const [entity] = Object.values(result);
  if (!entity) throw new OpenbisError("notFound", "The entity was not found");
  return entity.modificationDate;
}

/**
 * Adds a comment of the user to an entity. All comments are in one property,
 * so it is loaded first, and once more if someone else changed it meanwhile.
 *
 * @returns Why openBIS refused it, if the user can do something about it
 * @throws OpenbisError `session` or `server`
 */
export async function addComment(
  session: OpenbisSession,
  kind: CommentableKind,
  permId: string,
  text: string,
): Promise<AddCommentResult> {
  try {
    const [{ userId }, { assignments, values }] = await Promise.all([
      fetchSessionUser(session),
      fetchStoredValues(session, kind, permId),
    ]);
    const code = assignments.find(isCommentLog)?.propertyType.code;
    if (code === undefined)
      return { ok: false, error: "This type has no comments in openBIS." };

    let log = values[code];
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const next = appendComment(log, { date: new Date(), userId, text });
      if (next === null) return { ok: false, error: COMMENT_LOG_UNREADABLE };
      const result = await updateEntity(session, kind, permId, {
        properties: { [code]: next },
        before: { [code]: log ?? null },
      });
      if (result.ok)
        return {
          ok: true,
          // The comment is stored: an error now would make the user send it
          // again.
          modificationDate: await fetchModificationDate(
            session,
            kind,
            permId,
          ).catch(() => null),
        };
      if (!result.propertyConflicts)
        return {
          ok: false,
          error:
            result.formError ??
            Object.values(result.propertyErrors ?? {})[0] ??
            "openBIS did not accept the comment.",
        };
      log = result.propertyConflicts[code];
    }
    return {
      ok: false,
      error: "Others are adding comments at the same time. Try again.",
    };
  } catch (error) {
    const { formError } = toSaveFailure(error, {});
    return { ok: false, error: formError ?? "The comment was not saved." };
  }
}
