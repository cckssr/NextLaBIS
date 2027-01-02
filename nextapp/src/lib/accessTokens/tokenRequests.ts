/** What the page with the access tokens asks the server for from the browser. */
import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { readErrorCode } from "@/lib/logging/errorCode";
import type {
  NewAccessToken,
  TokenCreationResult,
  TokenRevocationResult,
} from "./accessToken";

/** @throws If the server did not answer */
async function send<Result>(
  method: "POST" | "DELETE",
  route: string,
  failure: string,
  body?: unknown,
): Promise<Result | { ok: false; formError: string; errorCode?: string }> {
  const response = await fetch(route, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok)
    return {
      ok: false,
      formError: failure,
      errorCode: readErrorCode(response),
    };
  return response.json();
}

export const requestNewToken = (
  token: NewAccessToken,
): Promise<TokenCreationResult> =>
  send(
    "POST",
    "/api/access-tokens",
    "The server could not create the token.",
    token,
  );

export const requestTokenRevocation = (
  id: string,
): Promise<TokenRevocationResult> =>
  send(
    "DELETE",
    `/api/access-tokens/${encodeURIComponent(id)}`,
    "The server could not revoke the token.",
  );
