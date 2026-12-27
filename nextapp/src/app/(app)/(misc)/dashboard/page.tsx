import { ActivitiesOverviewCard } from "@/components/dashboard/ActivitiesOverviewCard.server";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader.server";
import { SearchCard } from "@/components/dashboard/SearchCard.server";
import { SpacesOverviewCard } from "@/components/dashboard/SpacesOverviewCard.server";
import { Grid, GridCol, Stack } from "@mantine/core";
import { getDashboardOverview } from "@/lib/dashboard/getDashboardOverview";

/** More would push the rest of the page too far down. */
const MAX_SPACES = 4;

export default async function DashboardPage() {
  const { spaces } = await getDashboardOverview(MAX_SPACES);

  return (
    <Stack>
      <DashboardHeader />
      <SearchCard />
      {/* Spaces on the left, activities on the right. */}
      <Grid mt="md" gap="md">
        <GridCol span={8}>
          <SpacesOverviewCard maxSpaceCount={MAX_SPACES} spaces={spaces} />
        </GridCol>
        <GridCol span={4}>
          <ActivitiesOverviewCard />
        </GridCol>
      </Grid>
    </Stack>
  );
}
