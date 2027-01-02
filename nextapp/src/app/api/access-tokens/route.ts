import { NextResponse, type NextRequest } from "next/server";

import { parseNewToken } from "@/lib/accessTokens/accessToken";
import { createAccessToken } from "@/lib/accessTokens/changeAccessTokens";
import { answerWith } from "@/lib/auth/answerWith";

/** Creates an access token of the user. The answer is a `TokenCreationResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const token = parseNewToken(await request.json().catch(() => null));
  if (!token) return new NextResponse(null, { status: 400 });
  return answerWith(() => createAccessToken(token));
}
