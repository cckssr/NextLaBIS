import { ENTITIES_ROUTE } from "@/lib/entities/entityRequests";
import { entityHref } from "@/lib/utils/entityHref";
import type { AddComment } from "./model";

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
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};
