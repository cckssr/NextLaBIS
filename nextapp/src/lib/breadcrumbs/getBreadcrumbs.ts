import { runAsUser } from "@/lib/auth/getSession";
import { assertMockData } from "@/lib/mocks/assertMockData";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { fetchObjectPath } from "@/lib/openbis/fetchObjectPath";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getBreadcrumbsMock } from "./mockProvider";
import { toCrumb, type Crumb } from "./model";

/**
 * Fetch the breadcrumb trail (Space → … → entity) of an entity page.
 * The entity routes only carry one id, so the parent chain comes from data.
 * Without an openBIS server it returns mock data; with one, only objects are
 * connected.
 *
 * @param kind - Entity kind of the current page
 * @param id - Space code for a space, permId for every other kind
 * @returns Trail from the space down to the entity; empty if unknown
 */
export async function getBreadcrumbs(
  kind: OpenbisEntityKind,
  id: string,
): Promise<Crumb[]> {
  if (kind === "OBJECT" && getOpenbisServer()) {
    const path = await runAsUser((session) => fetchObjectPath(session, id));
    return path.map(toCrumb);
  }
  assertMockData();
  return getBreadcrumbsMock(kind, id);
}
