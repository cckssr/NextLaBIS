import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  NavigationFilter,
  type NavigationFilterProps,
} from "./NavigationFilter.client";

/** Holds the value like the tree does. */
function ControlledFilter(args: NavigationFilterProps) {
  const [value, setValue] = useState(args.value);
  return (
    <NavigationFilter
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange(next);
      }}
    />
  );
}

const meta = {
  title: "Shell/Navigation/NavigationFilter",
  component: NavigationFilter,
  args: { "aria-label": "Filter navigation", value: "", onChange: fn() },
  render: (args) => <ControlledFilter key={args.value} {...args} />,
} satisfies Meta<typeof NavigationFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const filter = canvas.getByRole("searchbox");
    await userEvent.type(filter, "sample");
    await expect(filter).toHaveValue("sample");
    await expect(args.onChange).toHaveBeenLastCalledWith("sample");
  },
};

export const Filled: Story = { args: { value: "sample 33" } };

export const EscapeClears: Story = {
  args: { value: "sample 33" },
  play: async ({ canvas, userEvent }) => {
    const filter = canvas.getByRole("searchbox");
    await userEvent.type(filter, "{Escape}");
    await expect(filter).toHaveValue("");
  },
};
