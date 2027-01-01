import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { createEntityType } from "@/lib/masterdata/changeTypes";
import { parseNewEntityType } from "@/lib/masterdata/parseTypeSettings";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

/** Creates a type without properties, or with those of another one. The answer is a `TypeChangeResult`. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ types: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const kind = parseTypeKind((await params).types);
  const type = parseNewEntityType(await request.json().catch(() => null));
  if (!kind || !type) return new NextResponse(null, { status: 400 });
  return answerWith(() => createEntityType(kind, type.settings, type.copyOf));
}
