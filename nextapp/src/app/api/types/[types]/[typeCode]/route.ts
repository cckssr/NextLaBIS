import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { deleteEntityType } from "@/lib/masterdata/changeTypes";
import { parseTypeFieldPatch } from "@/lib/masterdata/parseTypeFieldPatch";
import { saveTypeFields } from "@/lib/masterdata/saveTypeFields";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

interface Context {
  params: Promise<{ types: string; typeCode: string }>;
}

/**
 * Saves the properties of a type. The answer is a `TypeFieldResult`, also if
 * the user has to decide something first.
 */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { types, typeCode } = await params;
  const kind = parseTypeKind(types);
  const patch = parseTypeFieldPatch(await request.json().catch(() => null));
  if (!kind || !patch) return new NextResponse(null, { status: 400 });
  return answerWith(() => saveTypeFields(kind, typeCode, patch));
}

/** Deletes a type for good. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { types, typeCode } = await params;
  const kind = parseTypeKind(types);
  if (!kind) return new NextResponse(null, { status: 400 });
  return answerWith(() => deleteEntityType(kind, typeCode));
}
