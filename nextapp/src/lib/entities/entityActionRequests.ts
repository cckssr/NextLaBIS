// Actions on entities from the browser, through `/api/entities/*` and
// `/api/deletions/*`.

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { announceNavigationChange } from "@/lib/navigation/navigationChange";
import { entityHref, entityKindPath } from "@/lib/utils/entityHref";
import type {
  ChangeTags,
  DeleteEntity,
  DeletionResult,
  EntityActionResult,
  FreezeEntity,
  LoadMovePlaces,
  LoadOwnTags,
  MoveEntity,
  RestoreDeletion,
} from "./entityActions";
import { ENTITIES_ROUTE, SESSION_ENDED } from "./entityRequests";

type Refusal = Extract<EntityActionResult, { ok: false }>;

async function post<T extends EntityActionResult>(
  route: string,
  body: unknown,
): Promise<T | Refusal> {
  try {
    const response = await fetch(route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return await response.json();
    if (response.status === 401) return { ok: false, error: SESSION_ENDED };
  } catch {
    // The same as an error of the server: nobody knows whether it was done.
  }
  return {
    ok: false,
    error:
      "No answer from openBIS. Reload the page to see whether it was done.",
  };
}

const actionRoute = (
  kind: OpenbisEntityKind,
  permId: string,
  action: "freeze" | "tags" | "move" | "delete",
) => `${ENTITIES_ROUTE}${entityHref(kind, permId)}/${action}`;

/** For what the navigation tree shows. */
async function postAndUpdateTree<T extends EntityActionResult>(
  route: string,
  body: unknown,
): Promise<T | Refusal> {
  const result = await post<T>(route, body);
  if (result.ok) announceNavigationChange();
  return result;
}

export const requestFreeze: FreezeEntity = (kind, permId, flags) =>
  post(actionRoute(kind, permId, "freeze"), flags);

export const requestTagChange: ChangeTags = (kind, permId, patch) =>
  post(actionRoute(kind, permId, "tags"), patch);

export const requestMove: MoveEntity = (kind, permId, place) =>
  postAndUpdateTree(actionRoute(kind, permId, "move"), {
    kind: place.kind,
    permId: place.permId,
  });

export const requestDeletion: DeleteEntity = (kind, permId, reason) =>
  postAndUpdateTree<DeletionResult>(
    actionRoute(kind, permId, "delete"),
    reason,
  );

export const requestRestore: RestoreDeletion = (deletionId) =>
  postAndUpdateTree(
    `/api/deletions/${encodeURIComponent(deletionId)}/restore`,
    null,
  );

async function load<T>(route: string): Promise<T> {
  const response = await fetch(route);
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
}

/** @throws If they could not be loaded */
export const requestOwnTags: LoadOwnTags = () => load("/api/tags");

/** @throws If they could not be loaded */
export const requestMovePlaces: LoadMovePlaces = (kind) =>
  load(`${ENTITIES_ROUTE}${entityKindPath(kind)}/places`);
