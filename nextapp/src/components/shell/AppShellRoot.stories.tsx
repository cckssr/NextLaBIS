import { Paper, Stack, Text, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent } from "storybook/test";

import { shellRoutesMock } from "../../lib/mocks/mockShellRoutes";
import { spaceOverviewMock } from "../../lib/mocks/mockSpace";

import AppShellRoot from "./AppShellRoot.client";
import { Breadcrumbs } from "./Breadcrumbs.client";

const { space } = spaceOverviewMock[0];

/**
 * Variant of the application shell that receives breadcrumbs as a prop
 * instead of resolving them itself.
 */
const meta = {
  title: "Shell/AppShellRoot",
  component: AppShellRoot,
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
} satisfies Meta<typeof AppShellRoot>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No breadcrumbs passed, navigation collapsed. */
export const Default: Story = {};

/** Breadcrumbs element passed in, resolved for a collection route. */
export const WithBreadcrumbs: Story = {
  args: { breadcrumbs: <Breadcrumbs /> },
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.collection } },
  },
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelectorAll(".mantine-Breadcrumbs-root a"),
    ).toHaveLength(3);
  },
};

export const NavigationOpen: Story = {
  play: async ({ canvasElement }) => {
    const burger = canvasElement.querySelector<HTMLButtonElement>(
      ".mantine-Burger-root",
    );
    if (!burger) throw new Error("Burger button not found");
    await userEvent.click(burger);
    await expect(
      canvasElement.querySelector(".mantine-Burger-burger"),
    ).toHaveAttribute("data-opened");
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
