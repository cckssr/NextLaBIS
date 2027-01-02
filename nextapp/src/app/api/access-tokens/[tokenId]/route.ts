import type { NextRequest } from "next/server";

import { revokeAccessToken } from "@/lib/accessTokens/changeAccessTokens";
import { answerWith } from "@/lib/auth/answerWith";

interface Context {
  params: Promise<{ tokenId: string }>;
}

/** Revokes an access token. The answer is a `TokenRevocationResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { tokenId } = await params;
  return answerWith(() => revokeAccessToken(tokenId));
}
