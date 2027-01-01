import { runInSession } from "@/lib/auth/getSession";
import { fetchOwnTags } from "@/lib/openbis/fetchOwnTags";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getOwnTagsMock } from "./entityActionsMock";

/** All tags of the user in alphabetical order, also those on no entity. */
export async function getOwnTags(): Promise<string[]> {
  const tags = getOpenbisServer()
    ? await runInSession(fetchOwnTags)
    : getOwnTagsMock();
  return tags.toSorted((a, b) => a.localeCompare(b));
}
