import { Card, Grid, GridCol, Skeleton, Stack } from "@mantine/core";

import { LoadingPage } from "@/components/shared/LoadingPage/LoadingPage";
import { ActivitiesOverviewCard } from "./ActivitiesOverviewCard.server";
import { DashboardHeader } from "./DashboardHeader.server";
import { SearchCard } from "./SearchCard.server";

/** The dashboard while its spaces load. The other parts need no data. */
export function DashboardSkeleton() {
  return (
    <LoadingPage>
      <Stack>
        <DashboardHeader />
        <SearchCard />
        {/* Spaces on the left, activities on the right; below each other on phones. */}
        <Grid mt="md" gap="md">
          <GridCol span={{ base: 12, md: 8 }}>
            <Card withBorder p="lg" shadow="md" radius="lg">
              <Stack gap="md">
                <Skeleton height={20} maw={160} />
                <Skeleton height={120} radius="lg" />
                <Skeleton height={120} radius="lg" />
              </Stack>
            </Card>
          </GridCol>
          <GridCol span={{ base: 12, md: 4 }}>
            <ActivitiesOverviewCard />
          </GridCol>
        </Grid>
      </Stack>
    </LoadingPage>
  );
}
