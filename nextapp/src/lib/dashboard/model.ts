import type { SpaceDisplayData } from "@/types/openbis";

/** Data of the dashboard page. */
export type DashboardOverview = {
  /** Spaces shown in the spaces card. */
  spaces: SpaceDisplayData[];
};
