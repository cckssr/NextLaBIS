import { Paper, Stack, Text, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { shellRoutesMock } from "../../lib/mocks/mockShellRoutes";
import { spaceOverviewMock } from "../../lib/mocks/mockSpace";

import AppShellLayout from "./AppShellLayout.server";

const { space } = spaceOverviewMock[0];

/**
 * AppShellLayout is the server-side entry point used by the root layout; it
 * only forwards its children to AppShellContent. Interaction states (open
 * navigation, mobile) are covered in Shell/AppShellContent.
 */
const meta = {
  title: "Shell/AppShellLayout",
  component: AppShellLayout,
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: { pathname: shellRoutesMock.dashboard },
    },
  },
  args: {
    children: (
      <Stack>
        <Title order={2}>{space.code}</Title>
        <Paper withBorder p="md">
          <Text>{space.description}</Text>
        </Paper>
      </Stack>
    ),
  },
} satisfies Meta<typeof AppShellLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Dashboard route: no breadcrumbs. */
export const Default: Story = {};

/** Project route: breadcrumbs show Space → Project. */
export const ProjectRoute: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.project } },
  },
};

export const EmptyContent: Story = {
  args: { children: null },
};
