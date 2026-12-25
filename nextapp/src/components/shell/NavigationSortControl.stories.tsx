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
  title: "Shell/NavigationSortControl",
  component: NavigationSortControl,
  args: { value: "changed", onChange: fn() },
  argTypes: {
    value: {
      control: "inline-radio",
      options: ["changed", "created", "name"],
    },
  },
  render: (args) => <ControlledSort key={args.value} {...args} />,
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
    await expect(args.onChange).toHaveBeenCalledWith("name");
    await expect(canvas.getByRole("radio", { name: "Name" })).toBeChecked();
  },
};
