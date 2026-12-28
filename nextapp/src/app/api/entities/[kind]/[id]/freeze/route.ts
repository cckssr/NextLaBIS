import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parseFreezeFlags } from "@/lib/entities/entityActionParams";
import { readEntityRequest } from "@/lib/entities/readEntityRequest";
import { freezeEntity } from "@/lib/entities/runEntityAction";

/** Freezes an entity for good. The answer is an `EntityActionResult`. */
export async function POST(request: Request) {
  const entity = await readEntityRequest(request);
  if (typeof entity === "number")
    return new NextResponse(null, { status: entity });
  const { kind, id, body } = entity;
  const flags = parseFreezeFlags(kind, body);
  if (!flags) return new NextResponse(null, { status: 400 });
  return answerWith(() => freezeEntity(kind, id, flags));
}
