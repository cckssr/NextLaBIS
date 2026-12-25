import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { NavigationFilter } from "./NavigationFilter.client";

const meta = {
  title: "Shell/NavigationFilter",
  component: NavigationFilter,
  args: { "aria-label": "Filter navigation", value: "", onChange: fn() },
} satisfies Meta<typeof NavigationFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "q");
    await expect(args.onChange).toHaveBeenCalledWith("q");
  },
};

export const Filled: Story = { args: { value: "sample 33" } };
