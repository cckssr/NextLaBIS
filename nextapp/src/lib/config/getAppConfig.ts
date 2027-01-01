import { connection } from "next/server";

import type { AppConfig } from "./model";
import { parseAppConfig } from "./parseAppConfig";

/**
 * Settings of this server from its environment variables.
 *
 * Waits for a request: Next.js would otherwise read them while building, and
 * one build could not be used for several servers.
 */
export async function getAppConfig(): Promise<AppConfig> {
  await connection();
  return parseAppConfig(process.env);
}
