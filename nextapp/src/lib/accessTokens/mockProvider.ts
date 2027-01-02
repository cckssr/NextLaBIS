// Mock data provider for access tokens
// Without an openBIS server, they last until the server restarts and open nothing

import { commonUsers } from "@/lib/mocks/commonUsers";
import {
  getTokenState,
  type AccessToken,
  type AccessTokens,
  type NewAccessToken,
  type TokenCreationResult,
  type TokenRevocationResult,
} from "./accessToken";

const DAY = 86_400_000;
/** The defaults of openBIS. */
const MAX_VALIDITY = 30 * DAY;
const WARNING_PERIOD = 5 * DAY;

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockAccessTokens?: Omit<AccessToken, "state">[];
};

const stored = (holder.mockAccessTokens ??= []);

/** See `getAccessTokens`. */
export const getAccessTokensMock = (): AccessTokens => ({
  isEnabled: true,
  maxValidity: MAX_VALIDITY,
  tokens: stored.map((token) => ({
    ...token,
    state: getTokenState(token.validTo, new Date(), WARNING_PERIOD),
  })),
});

/** See `createAccessToken`. */
export function createAccessTokenMock({
  name,
  validTo,
}: NewAccessToken): TokenCreationResult {
  const created = new Date();
  const end = new Date(
    Math.min(validTo.getTime(), created.getTime() + MAX_VALIDITY),
  );
  stored.unshift({
    id: crypto.randomUUID(),
    name,
    owner: commonUsers.mariaGarcia,
    isOwn: true,
    created,
    validTo: end,
    lastUsed: null,
  });
  return {
    ok: true,
    secret: `mock-token-${crypto.randomUUID()}`,
    validTo: end.toISOString(),
  };
}

/** See `revokeAccessToken`. */
export function revokeAccessTokenMock(id: string): TokenRevocationResult {
  const index = stored.findIndex((token) => token.id === id);
  if (index === -1)
    return { ok: false, formError: "This token no longer exists." };
  stored.splice(index, 1);
  return { ok: true };
}
