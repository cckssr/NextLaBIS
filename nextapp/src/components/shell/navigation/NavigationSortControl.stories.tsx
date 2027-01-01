import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  NavigationSortControl,
  type NavigationSortControlProps,
} from "./NavigationSortControl.client";

/** Holds the value like the tree does. */
function ControlledSort(args: NavigationSortControlProps) {
  const [value, setValue] = useState(args.value);
  return (
    <NavigationSortControl
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange(next);
      }}
    />
  );
}

const meta = {
  title: "Shell/Navigation/NavigationSortControl",
  component: NavigationSortControl,
  args: { value: { by: "changed", direction: "desc" }, onChange: fn() },
  render: (args) => (
    <ControlledSort
      key={`${args.value.by} ${args.value.direction}`}
      {...args}
    />
  ),
  decorators: [
    (Story) => (
      <Box w={284}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NavigationSortControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("radio", { name: "Changed" })).toBeChecked();
    await userEvent.click(canvas.getByRole("radio", { name: "Name" }));
    await expect(args.onChange).toHaveBeenCalledWith({
      by: "name",
      direction: "asc",
    });
    await expect(canvas.getByRole("radio", { name: "Name" })).toBeChecked();
  },
};

/** The button shows the direction; another field starts in its usual one. */
export const Direction: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Newest first/ }));
    await expect(
      canvas.getByRole("button", { name: /Oldest first/ }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: "Name" }));
    await userEvent.click(canvas.getByRole("button", { name: /A to Z/ }));
    await expect(canvas.getByRole("button", { name: /Z to A/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: "Created" }));
    await expect(
      canvas.getByRole("button", { name: /Newest first/ }),
    ).toBeVisible();
  },
};
