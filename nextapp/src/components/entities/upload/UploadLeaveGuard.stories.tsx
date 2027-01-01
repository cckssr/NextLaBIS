import { Anchor } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { MouseEvent } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { UploadLeaveGuard } from "./UploadLeaveGuard.client";

/** Stands for the router: takes the click, so the story stays open. */
const onNavigate = fn((event: MouseEvent) => event.preventDefault());

const meta = {
  title: "Entities/Upload/UploadLeaveGuard",
  component: UploadLeaveGuard,
  args: { active: true },
  beforeEach: () => void onNavigate.mockClear(),
  render: (args) => (
    <>
      <Anchor href="/dashboard" onClick={onNavigate}>
        Dashboard
      </Anchor>
      <UploadLeaveGuard {...args} />
    </>
  ),
} satisfies Meta<typeof UploadLeaveGuard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("dialog", { name: "Stop the upload?" });
    await expect(onNavigate).not.toHaveBeenCalled();
  },
};

export const Leave: Story = {
  play: async (context) => {
    await Default.play?.(context);
    await context.userEvent.click(
      screen.getByRole("button", { name: "Leave" }),
    );
    await expect(onNavigate).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** Nothing is sent: the link works at once. */
export const Inactive: Story = {
  args: { active: false },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Dashboard" }));
    await expect(onNavigate).toHaveBeenCalledOnce();
  },
};
