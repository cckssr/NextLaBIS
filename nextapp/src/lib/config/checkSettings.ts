import { logger } from "@/lib/logging/logger";
import { checkServerUrl } from "@/lib/openbis/checkServerUrl";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { parseOperatorLinks } from "./parseOperatorLinks";
import { APP_VERSION } from "./version";

/**
 * Checks the settings when the server starts, and ends it if they are wrong:
 * it would otherwise look fine until the first login. A wrong link is no reason
 * to end it.
 */
export function checkSettings(): void {
  for (const variable of parseOperatorLinks(process.env).invalid)
    logger.error(`${variable} is not a valid address, its link is missing`);

  const server = getOpenbisServer();
  if (!server) {
    // Only the development server has mock data (next.config.ts).
    if (process.env.NODE_ENV === "production")
      refuseToStart(
        "OPENBIS_URL is not set: the address of the openBIS server",
      );
    logger.info("Server started with mock data", { version: APP_VERSION });
    return;
  }
  const problem = checkServerUrl(server.baseUrl);
  if (problem) refuseToStart(problem);
  logger.info("Server started with openBIS", {
    version: APP_VERSION,
    // Only the origin: an address can contain a password.
    openbis: new URL(server.baseUrl).origin,
  });
}

function refuseToStart(problem: string): never {
  logger.error(problem);
  process.exit(1);
}
