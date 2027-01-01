import { runInSession } from "@/lib/auth/getSession";
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import { fetchKindProperties } from "@/lib/openbis/fetchSearchOptions";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getKindPropertiesMock } from "./mockProvider";
import type { KindProperties } from "./model";

/**
 * All properties that a condition of an advanced search can be about. Without
 * an openBIS server, from the mock data.
 */
export async function getKindProperties(
  kind: TypedKind,
): Promise<KindProperties> {
  if (!getOpenbisServer()) return getKindPropertiesMock(kind);
  return runInSession((session) => fetchKindProperties(session, kind));
}
