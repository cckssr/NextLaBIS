import type { WithName } from "@/lib/entities/model";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import type { SampleDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ROW } from "./fetchOptions";
import { callOpenbis, type OpenbisSession } from "./rpc";
import { objects } from "./searchCriteria";
import { toObjectRow } from "./toModel";

/** Loads the objects that match all criteria, as lists show them. */
export async function searchObjects(
  session: OpenbisSession,
  ...criteria: unknown[]
): Promise<WithName<OpenbisObject>[]> {
  const result = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [objects(...criteria), ROW.OBJECT],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => toObjectRow(reader, ref));
}
