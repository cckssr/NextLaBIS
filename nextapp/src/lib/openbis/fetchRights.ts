import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { toPermId } from "./entityRequests";
import { fetchSpaceRoles } from "./fetchSpaceRoles";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/** What the API calls the rights for an entity that exists. */
type Right = "UPDATE" | "DELETE";

/**
 * Loads what the user has the right to do with entities of one kind. Something
 * frozen stays as it is anyway.
 *
 * @returns The rights for the entity with a permId; the space has its code
 */
export async function fetchRights(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permIds: readonly string[],
): Promise<(permId: string) => ReadonlySet<Right>> {
  // openBIS leaves spaces out of the answer below, and only administrators
  // can change them.
  if (kind === "SPACE") {
    const roleIn = await fetchSpaceRoles(session);
    return (permId) =>
      new Set(roleIn(permId) === "ADMIN" ? ["UPDATE", "DELETE"] : []);
  }
  if (permIds.length === 0) return () => new Set();
  const result = await callOpenbis<Record<string, { rights: Right[] }>>(
    session,
    "getRights",
    [
      permIds.map((permId) => toPermId(kind, permId)),
      dto("rights.fetchoptions.RightsFetchOptions"),
    ],
  );
  return (permId) => new Set(result[permId]?.rights);
}
