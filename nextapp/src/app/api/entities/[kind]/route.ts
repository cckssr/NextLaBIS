import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { createEntity } from "@/lib/entities/createEntity";
import { parseEntityCreation } from "@/lib/entities/entityCreation";
import { parseEntityKind } from "@/lib/utils/entityHref";

/**
 * Creates an entity. The answer is an `EntityCreationResult`, also if openBIS
 * refused it for a reason the user can do something about.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ kind: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const kind = parseEntityKind((await params).kind);
  const creation =
    kind && parseEntityCreation(kind, await request.json().catch(() => null));
  if (!creation) return new NextResponse(null, { status: 400 });
  return answerWith(() => createEntity(creation));
}
