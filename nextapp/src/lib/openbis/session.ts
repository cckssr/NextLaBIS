import type { PersonRef } from "@/lib/model/OpenBISModel";
import type { PersonDto, Ref } from "./dto";
import { createDtoReader } from "./dtoReader";
import { checkRelease, getServerCapabilities } from "./getServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import {
  callOpenbis,
  callPublic,
  type OpenbisServer,
  type OpenbisSession,
} from "./rpc";
import { toPerson } from "./toModel";

/**
 * Opens a new openBIS session. A server with another API version never gets
 * the password.
 *
 * @returns Its token; `null` if user or password is wrong
 * @throws UnsupportedServerError if NextLaBIS does not support the server
 */
export async function login(
  server: OpenbisServer,
  userId: string,
  password: string,
): Promise<string | null> {
  await getServerCapabilities(server);
  const token = await callPublic<string | null>(server, "login", [
    userId,
    password,
  ]);
  if (token === null) return null;
  const session = { ...server, token };
  try {
    await checkRelease(session);
  } catch (error) {
    // Nobody would use the session; the first error says more.
    await logout(session).catch(() => undefined);
    throw error;
  }
  return token;
}

/** Ends an openBIS session. No error if it has already ended. */
export async function logout(session: OpenbisSession): Promise<void> {
  await callOpenbis(session, "logout");
}

/**
 * The user of a session.
 *
 * @throws OpenbisError of the category `session` if the session has ended
 */
export async function fetchSessionUser(
  session: OpenbisSession,
): Promise<PersonRef> {
  const result = await callOpenbis<{ person: Ref<PersonDto> | null } | null>(
    session,
    "getSessionInformation",
  );
  if (!result) throw new OpenbisError("session", "The session has ended");
  const user = toPerson(createDtoReader(result), result.person);
  if (!user) throw new OpenbisError("server", "The session has no user");
  return user;
}
