import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { ErrorCode } from "./ErrorCode.client";

const meta = {
  title: "Shared/ErrorCode",
  component: ErrorCode,
  args: { code: "4f9c02e1" },
} satisfies Meta<typeof ErrorCode>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("4f9c02e1")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Copy error code" }),
    ).toBeEnabled();
  },
};

/** The server did not answer, so there is nothing to look up. */
export const NoCode: Story = {
  args: { code: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/Error code/)).toBeNull();
  },
};
