import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import { callPublic, type OpenbisServer } from "./rpc";

/**
 * What the server can do. Works before login.
 *
 * @throws OpenbisError if NextLaBIS does not support the version
 */
export async function getServerCapabilities(
  server: OpenbisServer,
): Promise<ServerCapabilities> {
  const majorVersion = await callPublic<number>(server, "getMajorVersion");
  if (majorVersion !== 3 && majorVersion !== 7)
    throw new OpenbisError(
      "server",
      `NextLaBIS supports openBIS 20.10 and 7, but this server has API version ${majorVersion}`,
    );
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
