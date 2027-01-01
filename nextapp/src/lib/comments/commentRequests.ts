import { ENTITIES_ROUTE } from "@/lib/entities/entityRequests";
import { readErrorCode } from "@/lib/logging/errorCode";
import { entityHref } from "@/lib/utils/entityHref";
import type { AddComment } from "./model";

export const COMMENT_FAILED =
  "The comment may not have been saved. Reload the page to check.";

/** Asks the server to add a comment. */
export const requestComment: AddComment = async (kind, permId, text) => {
  const response = await fetch(
    `${ENTITIES_ROUTE}${entityHref(kind, permId)}/comments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    },
  );
  // The login page must not replace unsaved changes on the page.
  if (response.status === 401)
    return {
      ok: false,
      error:
        "Your session has ended. Sign in again in another browser tab, then try again.",
    };
  if (!response.ok)
    return {
      ok: false,
      error: COMMENT_FAILED,
      errorCode: readErrorCode(response),
    };
  return response.json();
};
