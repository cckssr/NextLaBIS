import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import {
  changePropertyType,
  deletePropertyType,
} from "@/lib/masterdata/changeTypes";
import { findPropertyType } from "@/lib/masterdata/findPropertyType";
import { parsePropertyTypeChanges } from "@/lib/masterdata/parseTypeSettings";

interface Context {
  params: Promise<{ propertyCode: string }>;
}

/** A property type with its terms, as a form needs it; `null` if there is none. */
export async function GET(_request: NextRequest, { params }: Context) {
  const { propertyCode } = await params;
  return answerWith(() => findPropertyType(propertyCode));
}

/** Changes some settings. The answer is a `TypeChangeResult`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { propertyCode } = await params;
  const changes = parsePropertyTypeChanges(
    await request.json().catch(() => null),
  );
  if (!changes) return new NextResponse(null, { status: 400 });
  return answerWith(() => changePropertyType(propertyCode, changes));
}

/** Deletes it for good. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { propertyCode } = await params;
  return answerWith(() => deletePropertyType(propertyCode));
}
