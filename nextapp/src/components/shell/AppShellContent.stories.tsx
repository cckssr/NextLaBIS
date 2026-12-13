import { Paper, Stack, Text, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent } from "storybook/test";

import { getBreadcrumbsMock } from "../../lib/breadcrumbs/mockProvider";
import { qd_batch_001_objects } from "../../lib/mocks/mockCollectionObjects";
import { shellRoutesMock } from "../../lib/mocks/mockShellRoutes";
import { spaceOverviewMock } from "../../lib/mocks/mockSpace";

import AppShellContent from "./AppShellContent.client";
import { Breadcrumbs } from "./Breadcrumbs.client";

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

/** Dashboard route: navigation collapsed. */
export const Default: Story = {};

export const NavigationOpen: Story = {
  play: openNavigation,
};

const object = qd_batch_001_objects[0];

/**
 * Entity page in the shell: the page renders its breadcrumb trail as the first
 * element of the main area (#597), below the fixed header.
 */
export const EntityPage: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.object } },
  },
  args: {
    children: (
      <Stack>
        <Breadcrumbs crumbs={getBreadcrumbsMock("OBJECT", object.permId)} />
        <Title order={2}>{object.code}</Title>
        <Paper withBorder p="md">
          <Text>{object.description}</Text>
        </Paper>
      </Stack>
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail).toBeVisible();
    const header = canvasElement.querySelector("header");
    if (!header) throw new Error("AppShell header not found");
    await expect(trail.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      header.getBoundingClientRect().bottom,
    );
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
