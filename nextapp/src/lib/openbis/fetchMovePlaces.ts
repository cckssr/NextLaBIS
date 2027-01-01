import type { EntityPlace } from "@/lib/entities/newEntity";
import type { MovableKind } from "@/lib/entities/movePlace";
import { fetchPlaces } from "./fetchPlaces";
import { fetchRights } from "./fetchRights";
import { getServerCapabilities } from "./getServerCapabilities";
import type { OpenbisSession } from "./rpc";

/**
 * Whether the user has the right to move an entity away. openBIS 7 asks for
 * the right to change it; 20.10 asks for a power user, who can also delete it.
 */
export const hasMoveRight = async (
  session: OpenbisSession,
  rights: ReadonlySet<"UPDATE" | "DELETE">,
): Promise<boolean> =>
  rights.has("DELETE") ||
  (rights.has("UPDATE") &&
    (await getServerCapabilities(session)).majorVersion === 7);

/** Loads where the user can move an entity of a kind. */
export async function fetchMovePlaces(
  session: OpenbisSession,
  kind: MovableKind,
): Promise<EntityPlace[]> {
  const [{ majorVersion }, places] = await Promise.all([
    getServerCapabilities(session),
    fetchPlaces(session, kind),
  ]);
  // On openBIS 7, whoever can create something in a place can move it there.
  // For projects, 20.10 asks for the same role for both.
  if (majorVersion === 7 || kind === "PROJECT") return places;

  const idsOf = (placeKind: EntityPlace["kind"]) =>
    places.filter((p) => p.kind === placeKind).map((p) => p.permId);
  // Apart, because a project and a collection can have the same permId.
  const [ofProject, ofCollection] = await Promise.all([
    fetchRights(session, "PROJECT", idsOf("PROJECT")),
    fetchRights(session, "COLLECTION", idsOf("COLLECTION")),
  ]);
  return places.filter((place) =>
    (place.kind === "PROJECT" ? ofProject : ofCollection)(place.permId).has(
      "DELETE",
    ),
  );
}
