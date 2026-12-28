import type { SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { TAG } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/** The codes of all tags of the user; openBIS never returns those of others. */
export async function fetchOwnTags(session: OpenbisSession): Promise<string[]> {
  const result = await callOpenbis<SearchResultDto<{ code: string }>>(
    session,
    "searchTags",
    [dto("tag.search.TagSearchCriteria"), TAG],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => reader.read(ref).code);
}
