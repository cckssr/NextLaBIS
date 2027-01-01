import { toReturnPath } from "./returnPath";

/** What the login form sends. */
export interface Credentials {
  userId: string;
  password: string;
}

/**
 * Why a login failed: wrong user or password, openBIS does not answer, or it
 * has a version that NextLaBIS does not support.
 */
export type SignInFailure = "rejected" | "unavailable" | "unsupported";

const SESSION_ROUTE = "/api/session";

/**
 * Signs this browser in and opens `returnPath`.
 *
 * @returns Only if it failed; otherwise the new page is already loading
 */
export async function signIn(
  credentials: Credentials,
  returnPath: string,
): Promise<SignInFailure | null> {
  try {
    const response = await fetch(SESSION_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    if (response.status === 401) return "rejected";
    if (response.status === 501) return "unsupported";
    if (!response.ok) return "unavailable";
  } catch {
    return "unavailable";
  }
  // Loads everything anew: the router may have kept pages of another user.
  window.location.assign(toReturnPath(returnPath));
  return null;
}

/**
 * Signs this browser out and opens the login page.
 *
 * @throws If the server did not answer; the user is then still signed in
 */
export async function signOut(): Promise<void> {
  const response = await fetch(SESSION_ROUTE, { method: "DELETE" });
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  window.location.assign("/login");
}
