import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, within } from "storybook/test";

import {
  PropertyDatePopover,
  type PropertyDatePopoverProps,
} from "./PropertyDatePopover.client";

function Controlled(args: PropertyDatePopoverProps) {
  const [value, setValue] = useState(args.value);
  return (
    <PropertyDatePopover
      {...args}
      value={value}
      onPick={(date) => {
        setValue(date);
        args.onPick(date);
      }}
    />
  );
}

const meta = {
  title: "Properties/Building blocks/PropertyDatePopover",
  component: PropertyDatePopover,
  args: { value: null, onPick: fn() },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof PropertyDatePopover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Without a value the calendar opens at the pinned "now" (March 2026). */
export const Empty: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pick a date" }));
    const day = await within(document.body).findByRole("button", {
      name: /10 March 2026/,
    });
    await userEvent.click(day);
    await expect(args.onPick).toHaveBeenCalledWith("2026-03-10");
  },
};

export const WithValue: Story = {
  args: { value: "2025-11-20" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pick a date" }));
    await expect(
      await within(document.body).findByRole("button", {
        name: /20 November 2025/,
      }),
    ).toHaveAttribute("data-selected", "true");
  },
};
