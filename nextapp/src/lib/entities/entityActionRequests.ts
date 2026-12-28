// Freezing and tagging from the browser, through `/api/entities/*`.

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";
import type {
  ChangeTags,
  EntityActionResult,
  FreezeEntity,
  LoadOwnTags,
} from "./entityActions";
import { ENTITIES_ROUTE } from "./entityRequests";

async function send(
  kind: OpenbisEntityKind,
  permId: string,
  action: "freeze" | "tags",
  body: unknown,
): Promise<EntityActionResult> {
  const route = `${ENTITIES_ROUTE}${entityHref(kind, permId)}/${action}`;
  try {
    const response = await fetch(route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return await response.json();
    if (response.status === 401)
      return {
        ok: false,
        error:
          "Your session has ended. Sign in again in another browser tab, then try again.",
      };
  } catch {
    // The same as an error of the server: nobody knows whether it was done.
  }
  return {
    ok: false,
    error:
      "No answer from openBIS. Reload the page to see whether it was done.",
  };
}

export const requestFreeze: FreezeEntity = (kind, permId, flags) =>
  send(kind, permId, "freeze", flags);

export const requestTagChange: ChangeTags = (kind, permId, patch) =>
  send(kind, permId, "tags", patch);

/** @throws If they could not be loaded */
export const requestOwnTags: LoadOwnTags = async () => {
  const response = await fetch("/api/tags");
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};
