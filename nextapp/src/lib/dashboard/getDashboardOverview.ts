import { assertMockData } from "@/lib/mocks/assertMockData";
import { getDashboardOverviewMock } from "./mockProvider";
import type { DashboardOverview } from "./model";

/**
 * Fetch the data of the dashboard page.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @returns Dashboard overview data
 */
export async function getDashboardOverview(): Promise<DashboardOverview> {
  // Phase 1: Use mock data
  assertMockData();
  return getDashboardOverviewMock();
}
