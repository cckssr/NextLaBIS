import { Paper, Stack, Text, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { shellRoutesMock } from "@/lib/mocks/mockShellRoutes";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import {
  getNavigationChildrenMock,
  getNavigationEntitiesMock,
  getNavigationPathMock,
} from "@/lib/navigation/mockProvider";
import { toPlainText } from "@/lib/richText/richTextValue";

import AppShellLayout from "./AppShellLayout.server";

const { space } = mockSpaceContents[0];

/**
 * AppShellLayout is the server-side entry point used by the root layout; it
 * only forwards its props to AppShellContent. Interaction states (open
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
    navigation: {
      loadChildren: async (query) => getNavigationChildrenMock(query),
      loadPath: async (kind, id) => getNavigationPathMock(kind, id),
      loadEntities: async (pages) => getNavigationEntitiesMock(pages),
    },
    children: (
      <Stack>
        <Title order={2}>{space.code}</Title>
        <Paper withBorder p="md">
          <Text>{toPlainText(space.description ?? "")}</Text>
        </Paper>
      </Stack>
    ),
  },
} satisfies Meta<typeof AppShellLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Dashboard route. */
export const Default: Story = {};

export const EmptyContent: Story = {
  args: { children: null },
};
