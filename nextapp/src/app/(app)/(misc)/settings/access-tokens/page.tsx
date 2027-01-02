import type { Metadata } from "next";

import { AccessTokenList } from "@/components/settings/AccessTokenList.client";
import { getAccessTokens } from "@/lib/accessTokens/getAccessTokens";

export const metadata: Metadata = { title: "Access tokens" };

/** Access tokens of the user, and for administrators those of all users. */
export default async function AccessTokensPage() {
  return <AccessTokenList {...await getAccessTokens()} />;
}
