import type { WithName } from "@/lib/entities/model";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import type { SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { ROW } from "./fetchOptions";
import { callOpenbis, type OpenbisSession } from "./rpc";
import { toObjectRow } from "./toModel";

/**
 * Loads the object a new one is made from.
 *
 * @returns `null` if the user does not see it, or it takes no children
 */
export async function fetchParent(
  session: OpenbisSession,
  permId: string,
): Promise<WithName<OpenbisObject> | null> {
  const result = await callOpenbis<Record<string, SampleDto>>(
    session,
    ENTITY_REQUESTS.OBJECT.get,
    [[toPermId("OBJECT", permId)], ROW.OBJECT],
  );
  const [ref] = Object.values(result);
  if (!ref) return null;
  const parent = toObjectRow(createDtoReader(result), ref);
  return parent.frozenForChildren ? null : parent;
}
