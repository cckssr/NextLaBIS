import { runAsUser } from "@/lib/auth/getSession";
import { fetchDashboardOverview } from "@/lib/openbis/fetchDashboardOverview";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getDashboardOverviewMock } from "./mockProvider";
import type { DashboardOverview } from "./model";

/**
 * Fetch the data of the dashboard page.
 * Without an openBIS server it returns mock data.
 *
 * @param maxSpaces How many spaces the page shows; all without it
 * @returns Dashboard overview data
 */
export async function getDashboardOverview(
  maxSpaces?: number,
): Promise<DashboardOverview> {
  if (!getOpenbisServer()) return getDashboardOverviewMock(maxSpaces);
  return runAsUser((session) => fetchDashboardOverview(session, maxSpaces));
}
