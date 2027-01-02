import { runInSession } from "@/lib/auth/getSession";
import {
  sendNewAccessToken,
  sendTokenRevocation,
} from "@/lib/openbis/accessTokens";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type {
  NewAccessToken,
  TokenCreationResult,
  TokenRevocationResult,
} from "./accessToken";
import { createAccessTokenMock, revokeAccessTokenMock } from "./mockProvider";

/** Creates a token of the user. Only its answer has the secret. */
export const createAccessToken = async (
  token: NewAccessToken,
): Promise<TokenCreationResult> =>
  getOpenbisServer()
    ? runInSession((session) => sendNewAccessToken(session, token))
    : createAccessTokenMock(token);

/** Makes a token useless for good. */
export const revokeAccessToken = async (
  id: string,
): Promise<TokenRevocationResult> =>
  getOpenbisServer()
    ? runInSession((session) => sendTokenRevocation(session, id))
    : revokeAccessTokenMock(id);
