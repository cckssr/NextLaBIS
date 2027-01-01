import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { getKindProperties } from "@/lib/search/getKindProperties";
import { hasTypes } from "@/lib/search/searchQuery";
import { parseEntityKind } from "@/lib/utils/entityHref";

/** The properties of all types of a kind, e.g. `kind=object`. */
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("kind");
  const kind = parseEntityKind(name ?? "");
  if (!hasTypes(kind)) return new NextResponse(null, { status: 400 });
  return answerWith(() => getKindProperties(kind));
}
