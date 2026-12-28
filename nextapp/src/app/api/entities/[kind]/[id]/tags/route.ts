import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parseTagPatch } from "@/lib/entities/entityActionParams";
import { readEntityRequest } from "@/lib/entities/readEntityRequest";
import { changeTags } from "@/lib/entities/runEntityAction";
import { isTaggableKind } from "@/lib/entities/tags";

/**
 * Changes the tags of the user on an entity. The answer is an
 * `EntityActionResult`.
 */
export async function POST(request: Request) {
  const entity = await readEntityRequest(request);
  if (typeof entity === "number")
    return new NextResponse(null, { status: entity });
  const { kind, id, body } = entity;
  const patch = parseTagPatch(body);
  if (!patch || !isTaggableKind(kind))
    return new NextResponse(null, { status: 400 });
  return answerWith(() => changeTags(kind, id, patch));
}
