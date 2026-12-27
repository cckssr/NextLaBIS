import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  navigationPathMock,
  navigationShortPathMock,
} from "@/lib/mocks/mockNavigation";

import {
  NavigationRecent,
  type NavigationRecentProps,
} from "./NavigationRecent.client";

/** Holds the state like the tree does. */
function ControlledRecent(args: NavigationRecentProps) {
  const [opened, setOpened] = useState(args.opened);
  return (
    <NavigationRecent
      {...args}
      opened={opened}
      onOpenedChange={(next) => {
        setOpened(next);
        args.onOpenedChange(next);
      }}
    />
  );
}

const nodes = [...navigationPathMock, ...navigationShortPathMock].reverse();

/**
 * Part of [Shell/Navigation/NavigationTree](?path=/docs/shell-navigation-navigationtree--docs). The
 * current page is not among the pages.
 */
const meta = {
  title: "Shell/Navigation/NavigationRecent",
  component: NavigationRecent,
  args: {
    nodes,
    expectedCount: nodes.length,
    opened: true,
    onOpenedChange: fn(),
    onOpenPage: fn(),
  },
  render: (args) => <ControlledRecent key={String(args.opened)} {...args} />,
  decorators: [
    (Story) => (
      <Box w={284}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NavigationRecent>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five pages at most. Long names end with "…"; the tooltip shows them. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(5);
    await userEvent.click(
      canvas.getByRole("button", { name: "Recently opened" }),
    );
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

export const Few: Story = { args: { nodes: nodes.slice(0, 2) } };

/** Keeps the space free, so that the tree below does not move. */
export const Loading: Story = { args: { nodes: undefined, expectedCount: 3 } };

/** On the first visit there is no section. */
export const Empty: Story = {
  args: { nodes: [], expectedCount: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("region")).toBeNull();
  },
};
