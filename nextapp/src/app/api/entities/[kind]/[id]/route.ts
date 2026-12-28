import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { ENTITIES_ROUTE } from "@/lib/entities/entityRequests";
import { parseEntityPatch } from "@/lib/entities/parseEntityPatch";
import { saveEntity } from "@/lib/entities/saveEntity";
import { parseEntityHref } from "@/lib/utils/entityHref";

/**
 * Saves the changes of an entity. The answer is an `EntitySaveResult`, also if
 * openBIS refused them for a reason the user can do something about.
 */
export async function PATCH(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const page = parseEntityHref(
    request.nextUrl.pathname.slice(ENTITIES_ROUTE.length),
  );
  const patch =
    page && parseEntityPatch(page.kind, await request.json().catch(() => null));
  if (!page || !patch) return new NextResponse(null, { status: 400 });
  return answerWith(() => saveEntity(page.kind, page.id, patch));
}
