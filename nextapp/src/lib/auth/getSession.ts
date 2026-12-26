import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import type { PersonRef } from "@/lib/model/OpenBISModel";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import { fetchSessionUser } from "@/lib/openbis/session";
import { getSessionStore } from "./browserSessions";
import { loginHref } from "./returnPath";
import { PATH_HEADER, SESSION_COOKIE } from "./sessionCookie";

/**
 * The openBIS session of the browser that sent the request. openBIS may have
 * ended it in the meantime; only a call shows that.
 *
 * @returns `null` if the browser is not signed in
 */
export const getSession = cache(async (): Promise<OpenbisSession | null> => {
  const server = getOpenbisServer();
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!server || !id) return null;
  const session = await getSessionStore().get(id);
  return session && { ...server, token: session.token };
});

/**
 * Runs an openBIS call of a page as its user. Without a session, or if openBIS
 * has ended it, the user gets the login page and then comes back.
 */
export async function runAsUser<T>(
  call: (session: OpenbisSession) => Promise<T>,
): Promise<T> {
  const session = await getSession();
  if (session) {
    try {
      return await call(session);
    } catch (error) {
      if (!(error instanceof OpenbisError && error.category === "session"))
        throw error;
      await getSessionStore().removeByToken(session.token);
    }
  }
  return redirect(loginHref((await headers()).get(PATH_HEADER)));
}

/** The user who is signed in, or the login page. */
export const getCurrentUser = cache((): Promise<PersonRef> =>
  runAsUser(fetchSessionUser),
);
