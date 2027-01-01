import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { changeEntityType } from "@/lib/masterdata/changeTypes";
import { parseEntityTypeChanges } from "@/lib/masterdata/parseTypeSettings";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

/**
 * Changes what a type has besides its properties. The answer is a
 * `TypeChangeResult`.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ types: string; typeCode: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { types, typeCode } = await params;
  const kind = parseTypeKind(types);
  const changes = parseEntityTypeChanges(
    await request.json().catch(() => null),
  );
  if (!kind || !changes) return new NextResponse(null, { status: 400 });
  return answerWith(() => changeEntityType(kind, typeCode, changes));
}
