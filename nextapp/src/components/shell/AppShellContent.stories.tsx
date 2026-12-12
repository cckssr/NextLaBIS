import { Paper, Stack, Text, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent } from "storybook/test";

import { shellRoutesMock } from "../../lib/mocks/mockShellRoutes";
import { spaceOverviewMock } from "../../lib/mocks/mockSpace";

import AppShellContent from "./AppShellContent.client";

const { space } = spaceOverviewMock[0];

/** Placeholder page rendered inside the shell's main area. */
function PageContent({ sections = 1 }: { sections?: number }) {
  return (
    <Stack>
      <Title order={2}>{space.code}</Title>
      {Array.from({ length: sections }, (_, i) => (
        <Paper key={i} withBorder p="md">
          <Text>{space.description}</Text>
        </Paper>
      ))}
    </Stack>
  );
}

const meta = {
  title: "Shell/AppShellContent",
  component: AppShellContent,
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: { pathname: shellRoutesMock.dashboard },
    },
  },
  args: {
    children: <PageContent />,
  },
} satisfies Meta<typeof AppShellContent>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the side navigation by clicking the burger in the top bar. */
const openNavigation: Story["play"] = async ({ canvasElement }) => {
  const burger = canvasElement.querySelector<HTMLButtonElement>(
    ".mantine-Burger-root",
  );
  if (!burger) throw new Error("Burger button not found");
  await userEvent.click(burger);
  await expect(
    canvasElement.querySelector(".mantine-Burger-burger"),
  ).toHaveAttribute("data-opened");
};

/** Counts the breadcrumb links rendered in the shell. */
const breadcrumbLinks = (canvasElement: HTMLElement) =>
  canvasElement.querySelectorAll(".mantine-Breadcrumbs-root a");

/** Dashboard route: navigation collapsed, no breadcrumbs. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(breadcrumbLinks(canvasElement)).toHaveLength(0);
  },
};

export const NavigationOpen: Story = {
  play: openNavigation,
};

/** Space route: breadcrumbs show the space. */
export const SpaceRoute: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.space } },
  },
  play: async ({ canvasElement }) => {
    await expect(breadcrumbLinks(canvasElement)).toHaveLength(1);
  },
};

/** Object route: full Space → Project → Collection → Object trail. */
export const ObjectRoute: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.object } },
  },
  play: async ({ canvasElement }) => {
    await expect(breadcrumbLinks(canvasElement)).toHaveLength(4);
  },
};

/** Content taller than the viewport scrolls below the fixed header. */
export const LongContent: Story = {
  args: {
    children: <PageContent sections={20} />,
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** On mobile the opened navigation covers the full width. */
export const MobileNavigationOpen: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: openNavigation,
};
