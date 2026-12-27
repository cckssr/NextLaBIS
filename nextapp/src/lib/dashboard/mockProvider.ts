// Mock data provider for the dashboard
// This will be replaced with real openBIS API calls in Phase 2

import { spaceDisplayDataMock } from "@/lib/mocks/mockSpaceDisplayData";
import type { DashboardOverview } from "./model";

/**
 * Get the dashboard data.
 * Phase 1: Returns the space view models from mockSpaceDisplayData.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param maxSpaces How many spaces the page shows
 * @returns Dashboard overview data
 */
export function getDashboardOverviewMock(maxSpaces: number): DashboardOverview {
  return { spaces: spaceDisplayDataMock.slice(0, maxSpaces) };
}
