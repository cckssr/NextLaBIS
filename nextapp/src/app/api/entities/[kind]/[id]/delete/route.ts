import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parseReason } from "@/lib/entities/entityActionParams";
import { readEntityRequest } from "@/lib/entities/readEntityRequest";
import { deleteEntity } from "@/lib/entities/runEntityAction";

/** Deletes an entity; the body is the reason. The answer is a `DeletionResult`. */
export async function POST(request: Request) {
  const entity = await readEntityRequest(request);
  if (typeof entity === "number")
    return new NextResponse(null, { status: entity });
  const { kind, id, body } = entity;
  const reason = parseReason(body);
  if (!reason) return new NextResponse(null, { status: 400 });
  return answerWith(() => deleteEntity(kind, id, reason));
}
