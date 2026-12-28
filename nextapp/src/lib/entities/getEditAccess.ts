import { getCurrentUser } from "@/lib/auth/getSession";
import { toDraftKey } from "@/lib/drafts/draftKey";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { fetchCanEdit } from "@/lib/openbis/fetchCanEdit";
import { fetchInstanceId } from "@/lib/openbis/fetchInstanceId";
import type { OpenbisSession } from "@/lib/openbis/rpc";

/** What the page of an entity needs to know before it offers *Edit*. */
export interface EditAccess {
  canEdit: boolean;
  /** Key of the user's local draft; only if the user can edit the entity. */
  draftKey?: string;
}

/** Get whether the user of a page can edit its entity in openBIS. */
export async function getEditAccess(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
): Promise<EditAccess> {
  const [canEdit, instance, { userId }] = await Promise.all([
    fetchCanEdit(session, kind, permId),
    fetchInstanceId(session),
    getCurrentUser(),
  ]);
  if (!canEdit) return { canEdit };
  return {
    canEdit,
    draftKey: toDraftKey({ instance, userId, kind, id: { permId } }),
  };
}
