import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { NavigationSortControl } from "./NavigationSortControl.client";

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
  },
};
