import type { NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { findPropertyType } from "@/lib/masterdata/findPropertyType";

/** A property type with its terms, as a form needs it; `null` if there is none. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ propertyCode: string }> },
) {
  const { propertyCode } = await params;
  return answerWith(() => findPropertyType(propertyCode));
}
