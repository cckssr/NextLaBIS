import type { PersonDto } from "./dto";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/**
 * A text that tells this openBIS installation from every other one (decision
 * 19). The API has no such id. The user `system` is as old as the database, so
 * a server that was set up anew gets another text at the same address.
 */
export async function fetchInstanceId(
  session: OpenbisSession,
): Promise<string> {
  const persons = await callOpenbis<
    Record<string, PersonDto & { registrationDate: number }>
  >(session, "getPersons", [
    [dto("person.id.PersonPermId", { permId: "system" })],
    dto("person.fetchoptions.PersonFetchOptions"),
  ]);
  const created = Object.values(persons).map((p) => p.registrationDate);
  return [session.baseUrl.replace(/\/+$/, ""), ...created].join(" ");
}
