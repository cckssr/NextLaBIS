import { parseEntityHref, type EntityPageId } from "@/lib/utils/entityHref";
import { ENTITIES_ROUTE } from "./entityRequests";

/** A request to `/api/entities/<kind>/<id>` or below, with its JSON body. */
export interface EntityRequest extends EntityPageId {
  body: unknown;
}

/** @returns The status to answer with if the request is none */
export async function readEntityRequest(
  request: Request,
): Promise<EntityRequest | 400 | 415> {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return 415;
  const { pathname } = new URL(request.url);
  const page = parseEntityHref(pathname.slice(ENTITIES_ROUTE.length));
  return page ? { ...page, body: await request.json().catch(() => null) } : 400;
}
