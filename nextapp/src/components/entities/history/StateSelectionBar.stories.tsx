import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { StateSelectionBar } from "./StateSelectionBar.client";

const meta = {
  title: "Entities/History/StateSelectionBar",
  component: StateSelectionBar,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    count: 2,
    editHref: "/object/20240115093015001-5001?use=A&use=B&at=1705311015000",
    onClear: fn(),
  },
} satisfies Meta<typeof StateSelectionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByText("2 values selected")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Edit with these values" }),
    ).toHaveAttribute("href", args.editHref);
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(args.onClear).toHaveBeenCalled();
  },
};

export const OneValue: Story = { args: { count: 1 } };

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
