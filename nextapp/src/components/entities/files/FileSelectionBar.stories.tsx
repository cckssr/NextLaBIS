import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { FileSelectionBar } from "./FileSelectionBar.client";

/** Shown by [FileTable](?path=/docs/entities-tables-filetable--docs). */
const meta = {
  title: "Entities/Files/FileSelectionBar",
  component: FileSelectionBar,
  args: { count: 3, onMove: fn(), onDelete: fn(), onClear: fn() },
} satisfies Meta<typeof FileSelectionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("3 selected");
    await userEvent.click(canvas.getByRole("button", { name: "Move" }));
    await expect(args.onMove).toHaveBeenCalledOnce();
  },
};

/** One after the other, which takes time for many files. */
export const Deleting: Story = {
  args: { count: 120, deleted: 17 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("17 of 120 deleted")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeDisabled();
  },
};

export const Narrow: Story = {
  globals: { viewport: { value: "mobile1" } },
};
