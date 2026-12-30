import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { searchEntities } from "@/lib/search/searchEntities";
import { MAX_SEARCH_LENGTH } from "@/lib/search/searchWords";

/** Entities of every kind that match the text `q`, while the user types. */
export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get("q");
  if (text === null || text.length > MAX_SEARCH_LENGTH)
    return new NextResponse(null, { status: 400 });
  return answerWith(() => searchEntities(text));
}
