import type { SpaceDisplayData } from "@/types/openbis";

/** Data of the dashboard page. */
export type DashboardOverview = {
  /** Spaces shown in the spaces card, those changed last first. */
  spaces: SpaceDisplayData[];
  /** How many the user sees in all. */
  total: number;
  /** Whether the page offers to create a space. */
  canCreateSpace: boolean;
};
