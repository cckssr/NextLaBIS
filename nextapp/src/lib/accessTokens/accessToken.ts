import type { PersonRef } from "@/lib/model/OpenBISModel";

/** Page with the access tokens of the user. */
export const ACCESS_TOKENS_HREF = "/settings/access-tokens";

export type TokenState = "valid" | "expiresSoon" | "expired";

/** A personal access token without its secret, which stays on the server. */
export interface AccessToken {
  /** Made from the secret, which cannot be found out from it. */
  id: string;
  name: string;
  owner: PersonRef;
  /** It belongs to the user who is signed in. */
  isOwn: boolean;
  created: Date;
  validTo: Date;
  state: TokenState;
  /** `null` until a program has signed in with it. */
  lastUsed: Date | null;
}

export interface AccessTokens {
  /** The administrator of the server can switch tokens off. */
  isEnabled: boolean;
  /** How long a token can be valid at most, in ms. */
  maxValidity: number;
  /** The latest first. Administrators of the server get those of all users. */
  tokens: AccessToken[];
}

export interface NewAccessToken {
  name: string;
  validTo: Date;
}

interface TokenFailure {
  ok: false;
  formError: string;
  /** Leads to the entry in the log of the server. */
  errorCode?: string;
}

export type TokenCreationResult =
  /** `validTo` can be earlier than asked for, and missing if openBIS did not tell it. */
  { ok: true; secret: string; validTo?: string } | TokenFailure;

export type TokenRevocationResult = { ok: true } | TokenFailure;

/** @param warningPeriod How long before its end a token expires soon, in ms */
export function getTokenState(
  validTo: Date,
  now: Date,
  warningPeriod: number,
): TokenState {
  const left = validTo.getTime() - now.getTime();
  if (left <= 0) return "expired";
  return left <= warningPeriod ? "expiresSoon" : "valid";
}

/** The day of a point in time where the user is, `YYYY-MM-DD`. */
export const toDay = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

/** The end of a day where the user is. @param day `YYYY-MM-DD` */
export const toEndOfDay = (day: string) => new Date(`${day}T23:59:59`);

/** The body of a request, or `null` if it is not a new token. */
export function parseNewToken(body: unknown): NewAccessToken | null {
  if (typeof body !== "object" || body === null) return null;
  const { name, validTo } = body as Record<string, unknown>;
  if (typeof name !== "string" || !name.trim()) return null;
  if (typeof validTo !== "string") return null;
  const end = new Date(validTo);
  // openBIS refuses an end in the past.
  return end.getTime() > Date.now()
    ? { name: name.trim(), validTo: end }
    : null;
}
