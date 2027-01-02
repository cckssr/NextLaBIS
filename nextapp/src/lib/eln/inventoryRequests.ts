import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { readErrorCode } from "@/lib/logging/errorCode";
import { announceNavigationChange } from "@/lib/navigation/navigationChange";
import type { SpaceUse } from "./inventory";
import type { ChangeResult } from "./model";

/**
 * Asks the server to move a space to the inventory or the lab notebook.
 *
 * @throws If the server did not answer
 */
export async function requestSpaceUse(
  code: string,
  use: SpaceUse,
): Promise<ChangeResult> {
  const response = await fetch(`/api/inventory/${encodeURIComponent(code)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ use }),
  });
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok)
    return {
      ok: false,
      formError: "The server could not save the change.",
      errorCode: readErrorCode(response),
    };
  const result: ChangeResult = await response.json();
  if (result.ok) announceNavigationChange();
  return result;
}
