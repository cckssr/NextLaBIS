import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { parseSearchParams } from "@/lib/objects/objectRequests";
import { searchObjects } from "@/lib/objects/searchObjects";

/** Objects to link as parents or children, while the user types. */
export async function GET(request: NextRequest) {
  const query = parseSearchParams(request.nextUrl.searchParams);
  if (!query) return new NextResponse(null, { status: 400 });
  return answerWith(() => searchObjects(query));
}
