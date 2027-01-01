import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type { SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { toPermId } from "./entityRequests";
import { ROW } from "./fetchOptions";
import { callOpenbis, type OpenbisSession } from "./rpc";
import { toReferenceObject } from "./toModel";

/**
 * Loads the objects that values of `OBJECT` properties refer to, by their
 * permIds.
 *
 * @returns Without those that do not exist or that the user may not see
 */
export async function fetchReferenceObjects(
  session: OpenbisSession,
  permIds: readonly string[],
): Promise<ObjectReferenceOption[]> {
  if (permIds.length === 0) return [];
  const result = await callOpenbis<Record<string, SampleDto>>(
    session,
    "getSamples",
    [permIds.map((permId) => toPermId("OBJECT", permId)), ROW.OBJECT],
  );
  const reader = createDtoReader(result);
  return Object.values(result).map((object) =>
    toReferenceObject(reader, object),
  );
}
