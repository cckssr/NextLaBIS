import type { PersonRef } from "@/lib/model/OpenBISModel";
import type { PersonDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toPerson } from "./toModel";

/** Loads users by their login names; unknown ones are left out. */
export async function fetchPersons(
  session: OpenbisSession,
  userIds: readonly string[],
): Promise<PersonRef[]> {
  if (userIds.length === 0) return [];
  const result = await callOpenbis<Record<string, PersonDto>>(
    session,
    "getPersons",
    [
      userIds.map((permId) => dto("person.id.PersonPermId", { permId })),
      PERSON,
    ],
  );
  const reader = createDtoReader(result);
  return Object.values(result).flatMap((ref) => toPerson(reader, ref) ?? []);
}
