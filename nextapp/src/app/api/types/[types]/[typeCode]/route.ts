import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parseTypeFieldPatch } from "@/lib/masterdata/parseTypeFieldPatch";
import { saveTypeFields } from "@/lib/masterdata/saveTypeFields";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

/**
 * Saves the properties of a type. The answer is a `TypeFieldResult`, also if
 * the user has to decide something first.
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
  const patch = parseTypeFieldPatch(await request.json().catch(() => null));
  if (!kind || !patch) return new NextResponse(null, { status: 400 });
  return answerWith(() => saveTypeFields(kind, typeCode, patch));
}
