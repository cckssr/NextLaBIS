import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import {
  loadNavigationChildrenMock,
  navigationPathMock,
} from "@/lib/mocks/mockNavigation";

import {
  NavigationList,
  type NavigationListProps,
} from "./NavigationList.client";

/** Holds the sort order like the tree does. */
function ListWithSort(args: NavigationListProps) {
  const [sort, setSort] = useState(args.sort);
  return (
    <NavigationList
      {...args}
      sort={sort}
      onSortChange={(next) => {
        setSort(next);
        args.onSortChange(next);
      }}
    />
  );
}

/** A whole level, as the drawer of `NavigationTree` shows it. */
const meta = {
  title: "Shell/Navigation/NavigationList",
  component: NavigationList,
  args: {
    loadChildren: loadNavigationChildrenMock,
    path: navigationPathMock.slice(0, 3),
    currentPath: navigationPathMock,
    sort: { by: "changed", direction: "desc" },
    onSortChange: fn(),
    onShowAll: fn(),
    onOpenPage: fn(),
  },
  argTypes: {
    loadChildren: { control: false },
    path: { control: false },
    currentPath: { control: false },
  },
  render: (args) => (
    <ListWithSort key={`${args.sort.by} ${args.sort.direction}`} {...args} />
  ),
  decorators: [
    (Story) => (
      <Box w={348} h={600}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NavigationList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The current page is added, because it is not among the first 50. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const more = await canvas.findByRole("button", { name: "Show 50 more" });
    await expect(canvas.getAllByRole("link")).toHaveLength(51);
    await expect(canvas.getByRole("link", { current: "page" })).toBeVisible();
    await userEvent.click(more);
    await waitFor(() =>
      expect(canvas.getAllByRole("link").length).toBeGreaterThanOrEqual(100),
    );
  },
};

export const Sort: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await canvas.findByRole("link", { name: /^QD sample 1,/ });
    await userEvent.click(canvas.getByRole("radio", { name: "Name" }));
    await expect(args.onSortChange).toHaveBeenCalledWith({
      by: "name",
      direction: "asc",
    });
    await waitFor(() =>
      expect(canvas.getAllByRole("link")[1]).toHaveTextContent("QD sample 2,"),
    );
  },
};

/** Opened from a level with a filter. */
export const Filtered: Story = {
  args: { defaultFilter: "sample 33" },
  play: async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getAllByRole("link")).toHaveLength(11));
    await userEvent.type(canvas.getByRole("searchbox"), "x");
    await expect(await canvas.findByText("Nothing found")).toBeVisible();
  },
};
