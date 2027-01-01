import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { PageError } from "./PageError.client";

const meta = {
  title: "Shell/PageError",
  component: PageError,
  args: { error: { digest: "2338462661" }, retry: fn() },
} satisfies Meta<typeof PageError>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The server could not load the page; the code leads to its log. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("2338462661")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Copy error code" }),
    ).toBeEnabled();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.retry).toHaveBeenCalledOnce();
  },
};

/** The page failed in the browser: no code, and openBIS is not to blame. */
export const BrowserError: Story = {
  args: { error: {} },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "This page stopped working" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/Error code/)).toBeNull();
  },
};
