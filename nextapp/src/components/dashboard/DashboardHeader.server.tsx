import { Button, Flex, Stack, Text, Title } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";

/** Title area of the dashboard. */
export const DashboardHeader = () => (
  <Flex align="center">
    {/* Title and greeting. */}
    <Stack justify="flex-start" align="flex-start">
      <Title order={1}>Dashboard</Title>
      <Text size="md" c="dimmed">
        Welcome back! Manage your research data and laboratory information.
      </Text>
    </Stack>
    {/* Create button, on wide screens only. */}
    <Button
      variant="filled"
      size="md"
      ml="auto"
      my="auto"
      leftSection={<IconPlus />}
      visibleFrom="md"
    >
      Create New Space
    </Button>
  </Flex>
);
