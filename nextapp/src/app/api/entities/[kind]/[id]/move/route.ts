import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parsePlace } from "@/lib/entities/entityActionParams";
import { isMovableKind } from "@/lib/entities/movePlace";
import { readEntityRequest } from "@/lib/entities/readEntityRequest";
import { moveEntity } from "@/lib/entities/runEntityAction";

/** Moves an entity to another place. The answer is an `EntityActionResult`. */
export async function POST(request: Request) {
  const entity = await readEntityRequest(request);
  if (typeof entity === "number")
    return new NextResponse(null, { status: entity });
  const { kind, id, body } = entity;
  if (!isMovableKind(kind)) return new NextResponse(null, { status: 404 });
  const place = parsePlace(kind, body);
  if (!place) return new NextResponse(null, { status: 400 });
  return answerWith(() => moveEntity(kind, id, place));
}
