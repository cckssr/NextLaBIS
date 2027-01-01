import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { getMovePlaces } from "@/lib/entities/getMovePlaces";
import { isMovableKind } from "@/lib/entities/movePlace";
import { parseEntityKind } from "@/lib/utils/entityHref";

/** Where the user can move an entity of this kind. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const kind = parseEntityKind((await params).kind);
  if (!kind || !isMovableKind(kind))
    return new NextResponse(null, { status: 404 });
  return answerWith(() => getMovePlaces(kind));
}
