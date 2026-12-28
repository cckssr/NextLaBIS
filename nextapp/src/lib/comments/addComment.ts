import { runInSession } from "@/lib/auth/getSession";
import { addComment as addCommentInOpenbis } from "@/lib/openbis/addComment";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { addCommentMock } from "./mockProvider";
import type { AddComment } from "./model";

/**
 * Add a comment of the user to an entity, in the format of the openBIS ELN.
 * Without an openBIS server, it is kept until the app restarts.
 *
 * @throws OpenbisError `session` or `server`; everything the user can do
 *   something about is in the result
 */
export const addComment: AddComment = async (kind, permId, text) =>
  getOpenbisServer()
    ? runInSession((session) =>
        addCommentInOpenbis(session, kind, permId, text),
      )
    : addCommentMock(kind, permId, text);
