import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { getNavigationChildren } from "@/lib/navigation/getNavigationChildren";
import { parseQueryParams } from "@/lib/navigation/navigationParams";

/** One level of the side navigation. */
export async function GET(request: NextRequest) {
  const query = parseQueryParams(request.nextUrl.searchParams);
  if (!query) return new NextResponse(null, { status: 400 });
  return answerWith(() => getNavigationChildren(query));
}
