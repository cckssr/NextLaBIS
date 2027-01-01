import { Group, Stack, Text, Title } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";

import { newEntityHref } from "@/lib/utils/entityHref";
import { LinkButton } from "./LinkButton.client";

export interface DashboardHeaderProps {
  /** Whether the user may create spaces; most may not. */
  canCreateSpace?: boolean;
}

/** Title area of the dashboard. */
export const DashboardHeader = ({
  canCreateSpace = false,
}: DashboardHeaderProps) => (
  <Group justify="space-between">
    {/* Title and greeting. */}
    <Stack justify="flex-start" align="flex-start">
      <Title order={1}>Dashboard</Title>
      <Text size="md" c="dimmed">
        Welcome back! Manage your research data and laboratory information.
      </Text>
    </Stack>
    {/* Below the title on phones. */}
    {canCreateSpace && (
      <LinkButton
        href={newEntityHref("SPACE")}
        size="md"
        leftSection={<IconPlus aria-hidden />}
      >
        Create New Space
      </LinkButton>
    )}
  </Group>
);
