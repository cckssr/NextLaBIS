import { runInSession } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { searchAllKinds } from "@/lib/openbis/searchAllKinds";
import { searchEntitiesMock } from "./mockProvider";
import type { SearchResult } from "./model";

/**
 * Find entities of every kind that the user may see: by code, name, permId, and
 * identifier, and by all properties. Every word has to match, in any order. The
 * start of a word is enough, in codes and names any part of it.
 * Without an openBIS server it searches the mock data.
 */
export async function searchEntities(text: string): Promise<SearchResult> {
  if (!getOpenbisServer()) return searchEntitiesMock(text);
  return runInSession((session) => searchAllKinds(session, text));
}
