import { assertMockData } from "@/lib/mocks/assertMockData";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { getBreadcrumbsMock } from "./mockProvider";
import type { Crumb } from "./model";

/**
 * Fetch the breadcrumb trail (Space → … → entity) of an entity page.
 * The entity routes only carry one id, so the parent chain comes from data.
 * In Phase 2, this will resolve the parents with the openBIS API instead of
 * mock data.
 *
 * @param kind - Entity kind of the current page
 * @param id - Space code for a space, permId for every other kind
 * @returns Trail from the space down to the entity; empty if unknown
 */
export async function getBreadcrumbs(
  kind: OpenbisEntityKind,
  id: string,
): Promise<Crumb[]> {
  // Phase 1: Use mock data
  assertMockData();
  return getBreadcrumbsMock(kind, id);
}
