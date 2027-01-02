import { runAsUser } from "@/lib/auth/getSession";
import { fetchAccessTokens } from "@/lib/openbis/accessTokens";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { AccessTokens } from "./accessToken";
import { getAccessTokensMock } from "./mockProvider";

/**
 * Get the access tokens of the user, the latest first. Administrators of the
 * server get those of all users.
 */
export const getAccessTokens = async (): Promise<AccessTokens> =>
  getOpenbisServer() ? runAsUser(fetchAccessTokens) : getAccessTokensMock();
