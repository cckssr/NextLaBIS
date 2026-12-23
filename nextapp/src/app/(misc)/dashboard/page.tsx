import { ActivitiesOverviewCard } from "@/components/dashboard/ActivitiesOverviewCard.server";
import { Header } from "@/components/dashboard/Header.server";
import { SearchCard } from "@/components/dashboard/SearchCard.server";
import { SpacesOverviewCard } from "@/components/dashboard/SpacesOverviewCard.server";
import { Grid, GridCol, Stack } from "@mantine/core";
import { getDashboardOverview } from "@/lib/dashboard/getDashboardOverview";

export default async function DashboardPage() {
  const { spaces } = await getDashboardOverview();

  return (
    <Stack>
      <Header />
      <SearchCard />
      <Grid mt="md" gap="md">
        {/* Spaces Card */}
        <GridCol span={8}>
          <SpacesOverviewCard maxSpaceCount={4} spaces={spaces} />
        </GridCol>
        <GridCol span={4}>
          {/* Recent Activities Card */}
          <ActivitiesOverviewCard />
        </GridCol>
      </Grid>
    </Stack>
  );
}
