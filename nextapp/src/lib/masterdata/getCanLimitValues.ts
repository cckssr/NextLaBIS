import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";

/**
 * Get whether a type can demand unique values or a pattern, which openBIS 20.10
 * cannot.
 */
export async function getCanLimitValues(): Promise<boolean> {
  const server = getOpenbisServer();
  return server
    ? (await getServerCapabilities(server)).assignmentPatternUnique
    : true;
}
