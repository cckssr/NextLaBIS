import { Card, Group, Text, Title, Stack } from "@mantine/core";
import { IconFolder } from "@tabler/icons-react";
import { SpaceCard } from "./SpaceCard.server";
import type { SpaceDisplayData } from "@/types/openbis";

interface SpacesOverviewCardProps {
  /**
   * Number of spaces to show at most.
   * TODO: Calculate it from the window size of the dashboard.
   */
  maxSpaceCount?: number;
  spaces: SpaceDisplayData[];
}

/** The spaces of the user with recent activity, one card each. */
export function SpacesOverviewCard({
  maxSpaceCount = 4,
  spaces,
}: SpacesOverviewCardProps) {
  return (
    <Card withBorder={true} p="lg" shadow="md" radius="lg">
      {/* Heading. */}
      <Group gap="md" align="center" mb="xs">
        <IconFolder size={20} aria-hidden />
        <Title order={2} size="h4">
          Your Spaces
        </Title>
      </Group>
      <Text c="dimmed">Overview of your spaces with recent activity</Text>
      {/* The first spaces, one card each. */}
      <Stack align="stretch" justify="flex-start" gap="md" mt="md">
        {spaces.slice(0, maxSpaceCount).map((space) => (
          <SpaceCard key={space.code} {...space} />
        ))}
      </Stack>
    </Card>
  );
}
