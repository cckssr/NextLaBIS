import { runAsUser } from "@/lib/auth/getSession";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { fetchEntityPath } from "@/lib/openbis/fetchEntityPath";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getBreadcrumbsMock } from "./mockProvider";
import { toCrumb, type Crumb } from "./model";

/**
 * Fetch the breadcrumb trail (Space → … → entity) of an entity page.
 * The entity routes only carry one id, so the parent chain comes from data.
 * Without an openBIS server it returns mock data.
 *
 * @param kind - Entity kind of the current page
 * @param id - Space code for a space, permId for every other kind
 * @returns Trail from the space down to the entity; empty if unknown
 */
export async function getBreadcrumbs(
  kind: OpenbisEntityKind,
  id: string,
): Promise<Crumb[]> {
  if (!getOpenbisServer()) return getBreadcrumbsMock(kind, id);
  const path = await runAsUser((session) => fetchEntityPath(session, kind, id));
  return path.map(toCrumb);
}
