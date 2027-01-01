import { ActivitiesOverviewCard } from "@/components/dashboard/ActivitiesOverviewCard.server";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader.server";
import { RecentPagesCard } from "@/components/dashboard/RecentPagesCard.client";
import { SpacesOverviewCard } from "@/components/dashboard/SpacesOverviewCard.server";
import type { Metadata } from "next";
import { Grid, GridCol, Stack } from "@mantine/core";
import { getDashboardOverview } from "@/lib/dashboard/getDashboardOverview";

export const metadata: Metadata = { title: "Dashboard" };

/** More would push the rest of the page too far down. */
const MAX_SPACES = 4;

export interface DashboardPageProps {
  /** `spaces=all` shows all of them, see `SpacesOverviewCard`. */
  searchParams: Promise<{ spaces?: string | string[] }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const showsAll = (await searchParams).spaces === "all";
  const { spaces, total, canCreateSpace } = await getDashboardOverview(
    showsAll ? undefined : MAX_SPACES,
  );

  return (
    <Stack>
      <DashboardHeader canCreateSpace={canCreateSpace} />
      {/* Spaces on the left, what the user did on the right; below each other on phones. */}
      <Grid mt="md" gap="md">
        <GridCol span={{ base: 12, md: 8 }}>
          <SpacesOverviewCard
            spaces={spaces}
            total={total}
            canCollapse={total > MAX_SPACES}
          />
        </GridCol>
        <GridCol span={{ base: 12, md: 4 }}>
          <Stack gap="md">
            <RecentPagesCard />
            <ActivitiesOverviewCard />
          </Stack>
        </GridCol>
      </Grid>
    </Stack>
  );
}
