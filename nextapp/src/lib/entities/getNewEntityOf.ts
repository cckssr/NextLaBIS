import { getCurrentUser, runAsUser } from "@/lib/auth/getSession";
import { toDraftKey } from "@/lib/drafts/draftKey";
import { fetchInstanceId } from "@/lib/openbis/fetchInstanceId";
import type { OpenbisNewEntity } from "@/lib/openbis/fetchNewEntity";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import type { NewEntity } from "./newEntity";

/** Get what the form for a new entity needs from openBIS, with its draft. */
export async function getNewEntityOf(
  fetchNew: (session: OpenbisSession) => Promise<OpenbisNewEntity | null>,
): Promise<NewEntity | null> {
  const [newEntity, instance, { userId }] = await runAsUser((session) =>
    Promise.all([
      fetchNew(session),
      fetchInstanceId(session),
      getCurrentUser(),
    ]),
  );
  if (!newEntity) return null;
  const { kind, type, source } = newEntity;
  return {
    ...newEntity,
    draftKey: toDraftKey({
      instance,
      userId,
      kind,
      id: { draftId: source ? `copy-of-${source.permId}` : type.code },
    }),
  };
}
