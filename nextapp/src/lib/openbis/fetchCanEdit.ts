import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { toPermId } from "./entityRequests";
import { fetchSpaceRoles } from "./fetchSpaceRoles";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/**
 * Whether the user has the right to change an entity. A frozen one stays as
 * it is anyway.
 */
export async function fetchCanEdit(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
): Promise<boolean> {
  // openBIS leaves spaces out of the answer below, and only administrators
  // can change them.
  if (kind === "SPACE")
    return (await fetchSpaceRoles(session))(permId) === "ADMIN";

  const result = await callOpenbis<Record<string, { rights: string[] }>>(
    session,
    "getRights",
    [[toPermId(kind, permId)], dto("rights.fetchoptions.RightsFetchOptions")],
  );
  return Object.values(result).some(({ rights }) => rights.includes("UPDATE"));
}
