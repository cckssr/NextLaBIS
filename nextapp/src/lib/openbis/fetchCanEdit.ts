import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { fetchRights } from "./fetchRights";
import type { OpenbisSession } from "./rpc";

/**
 * Whether the user has the right to change an entity. A frozen one stays as
 * it is anyway.
 */
export const fetchCanEdit = async (
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
): Promise<boolean> =>
  (await fetchRights(session, kind, [permId]))(permId).has("UPDATE");
