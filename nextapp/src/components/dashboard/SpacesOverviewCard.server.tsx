import { Card, Group, Text, Title, Stack } from "@mantine/core";
import { IconFolder } from "@tabler/icons-react";
import { LinkButton } from "./LinkButton.client";
import { SpaceCard } from "./SpaceCard.server";
import type { SpaceDisplayData } from "@/types/openbis";

interface SpacesOverviewCardProps {
  /** The spaces to show, those changed last first. */
  spaces: SpaceDisplayData[];
  /** How many there are in all. */
  total: number;
  /** All are shown, and that is more than the dashboard starts with. */
  canCollapse?: boolean;
}

/** The spaces of the user with recent activity, one card each. */
export function SpacesOverviewCard({
  spaces,
  total,
  canCollapse = false,
}: SpacesOverviewCardProps) {
  const hasMore = total > spaces.length;
  return (
    <Card withBorder={true} p="lg" radius="lg">
      {/* Heading. */}
      <Group gap="md" align="center" mb="xs">
        <IconFolder size={20} aria-hidden />
        <Title order={2} size="h4">
          Your Spaces
        </Title>
      </Group>
      <Text c="dimmed">Overview of your spaces with recent activity</Text>
      {/* One card per space. */}
      <Stack align="stretch" justify="flex-start" gap="md" mt="md">
        {spaces.map((space) => (
          <SpaceCard key={space.code} {...space} />
        ))}
      </Stack>
      {/* The way to the others, and back. As a link, it also works after a reload. */}
      {(hasMore || canCollapse) && (
        <LinkButton
          href={hasMore ? "/dashboard?spaces=all" : "/dashboard"}
          scroll={false}
          variant="default"
          fullWidth
          mt="md"
        >
          {hasMore ? `Show all ${total} spaces` : "Show fewer spaces"}
        </LinkButton>
      )}
    </Card>
  );
}
