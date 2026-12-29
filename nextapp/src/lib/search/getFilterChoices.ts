import { runInSession } from "@/lib/auth/getSession";
import { fetchFilterChoices } from "@/lib/openbis/fetchFilterChoices";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getFilterChoicesMock } from "./mockProvider";
import type { ChoiceSource } from "./model";
import type { FilterChoice } from "./searchFilters";

/**
 * What a filter offers, if that can be too much for every search page.
 * Without an openBIS server, from the mock data.
 */
export async function getFilterChoices(
  source: ChoiceSource,
): Promise<FilterChoice[]> {
  if (!getOpenbisServer()) return getFilterChoicesMock(source);
  return runInSession((session) => fetchFilterChoices(session, source));
}
