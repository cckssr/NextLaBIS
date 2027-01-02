import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import { UnsupportedServerError } from "./OpenbisError";
import {
  callOpenbis,
  callPublic,
  type OpenbisServer,
  type OpenbisSession,
} from "./rpc";

/**
 * What the server can do. Works before login.
 *
 * @throws UnsupportedServerError if NextLaBIS does not support the version
 */
export async function getServerCapabilities(
  server: OpenbisServer,
): Promise<ServerCapabilities> {
  const majorVersion = await callPublic<number>(server, "getMajorVersion");
  if (majorVersion !== 3 && majorVersion !== 7)
    throw new UnsupportedServerError(`API version ${majorVersion}`);
  const is7 = majorVersion === 7;
  return {
    majorVersion,
    arrayAndJsonTypes: is7,
    multiValue: is7,
    assignmentPatternUnique: is7,
    afs: is7,
    material: !is7,
    dollarInternalCodes: !is7,
  };
}

/** Releases of a line that is not supported, e.g. "19.06.5". */
const isUnsupported = (release: string) =>
  /^\d+\.\d/.test(release) && !/^(20\.10|7)\./.test(release);

/**
 * What the server tells after login. For an administrator, this contains its
 * passwords: use `toOpenbisInfo` for everything that a page shows.
 */
export const fetchServerInformation = (session: OpenbisSession) =>
  callOpenbis<Record<string, string | null>>(session, "getServerInformation");

/**
 * Checks the release of the server, which it tells only after login. Releases
 * before 20.10 can have the same API version 3. A name without a number, as of
 * a development build, is accepted.
 *
 * @throws UnsupportedServerError if NextLaBIS does not support the release
 */
export async function checkRelease(session: OpenbisSession): Promise<void> {
  const information = await fetchServerInformation(session);
  const release = information["openbis-version"];
  if (release && isUnsupported(release))
    throw new UnsupportedServerError(`openBIS ${release}`);
}
