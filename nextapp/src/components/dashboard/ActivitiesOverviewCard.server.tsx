import { Card, Group, Stack, Text, Title } from "@mantine/core";
import { IconActivity } from "@tabler/icons-react";

/**
 * Recent activities of the user.
 * TODO: Show the activities; the list is empty without a model for them.
 */
export function ActivitiesOverviewCard() {
  return (
    <Card withBorder={true} p="lg" shadow="md" radius="lg">
      {/* Heading. */}
      <Group gap="md" align="center" mb="xs">
        <IconActivity size={20} aria-hidden />
        <Title order={2} size="h4">
          Your Activities
        </Title>
      </Group>
      <Text c="dimmed">Overview of your recent activities</Text>
      {/* The activities. */}
      <Stack align="stretch" justify="flex-start" gap="md" mt="md"></Stack>
    </Card>
  );
}
