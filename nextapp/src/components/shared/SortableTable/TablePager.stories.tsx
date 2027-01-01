import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { TablePager } from "./TablePager.client";

/**
 * Used by [SortableTable](?path=/docs/shared-sortabletable--docs) with
 * `pageSize`, and by tables whose rows the server sends page by page.
 */
const meta = {
  title: "Shared/TablePager",
  component: TablePager,
  args: { page: 1, pageSize: 50, total: 240, onPage: fn() },
} satisfies Meta<typeof TablePager>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("1–50 of 240")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(args.onPage).toHaveBeenCalledWith(2);
  },
};

export const LastPage: Story = {
  args: { page: 5 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("201–240 of 240")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Next page" }),
    ).toBeDisabled();
  },
};
