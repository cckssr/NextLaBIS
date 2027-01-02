import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { changeGroupsOfType } from "@/lib/masterdata/changeTypeGroups";
import { parseTypeGroupChange } from "@/lib/masterdata/typeGroups";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

/** Changes the groups of an object type. The answer is a `TypeChangeResult`. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ types: string; typeCode: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { types, typeCode } = await params;
  const change = parseTypeGroupChange(await request.json().catch(() => null));
  if (parseTypeKind(types) !== "OBJECT" || !change)
    return new NextResponse(null, { status: 400 });
  return answerWith(() => changeGroupsOfType(typeCode, change));
}
