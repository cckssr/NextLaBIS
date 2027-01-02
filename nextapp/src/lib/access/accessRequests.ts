/** What the pages about users, groups, and roles ask the server for from the browser. */
import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { readErrorCode } from "@/lib/logging/errorCode";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import type { GroupChanges, NewRole } from "./model";

/** @throws If the server did not answer */
async function send(
  method: "POST" | "PATCH" | "DELETE",
  path: readonly string[],
  body?: unknown,
): Promise<TypeChangeResult> {
  const response = await fetch(
    `/api/${path.map(encodeURIComponent).join("/")}`,
    {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok)
    return {
      ok: false,
      formError: "The server could not save the change.",
      errorCode: readErrorCode(response),
    };
  return response.json();
}

export const requestNewUser = (userId: string) =>
  send("POST", ["users"], { userId });
export const requestUserActivation = (userId: string, isActive: boolean) =>
  send("PATCH", ["users", userId], { isActive });
export const requestUserDeletion = (userId: string) =>
  send("DELETE", ["users", userId]);

export const requestNewGroup = (code: string, description: string) =>
  send("POST", ["groups"], { code, description });
export const requestGroupChange = (code: string, changes: GroupChanges) =>
  send("PATCH", ["groups", code], changes);
export const requestGroupDeletion = (code: string) =>
  send("DELETE", ["groups", code]);

/** @param replacedId The role it replaces */
export const requestNewRole = (role: NewRole, replacedId?: string) =>
  replacedId === undefined
    ? send("POST", ["roles"], role)
    : send("PATCH", ["roles", replacedId], role);
export const requestRoleRemoval = (id: string) => send("DELETE", ["roles", id]);
