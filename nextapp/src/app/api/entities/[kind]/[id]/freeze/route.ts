import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parseFreezeScope } from "@/lib/entities/entityActionParams";
import { readEntityRequest } from "@/lib/entities/readEntityRequest";
import { freezeEntity } from "@/lib/entities/runEntityAction";

/** Freezes an entity, or only its files, for good. The answer is an `EntityActionResult`. */
export async function POST(request: Request) {
  const entity = await readEntityRequest(request);
  if (typeof entity === "number")
    return new NextResponse(null, { status: entity });
  const { kind, id, body } = entity;
  const scope = parseFreezeScope(kind, body);
  if (!scope) return new NextResponse(null, { status: 400 });
  return answerWith(() => freezeEntity(kind, id, scope));
}
