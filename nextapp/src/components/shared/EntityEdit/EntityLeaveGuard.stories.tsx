import { Anchor, Stack, Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { MouseEvent } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { EntityLeaveGuard } from "./EntityLeaveGuard.client";

/** Stands for the router: takes the click, so the story stays open. */
const onNavigate = fn((event: MouseEvent) => event.preventDefault());

const meta = {
  title: "Shared/EntityEdit/EntityLeaveGuard",
  component: EntityLeaveGuard,
  args: { changeCount: 2, backup: "kept" },
  argTypes: {
    backup: { control: "inline-radio", options: ["none", "pending", "kept", "failed"] },
  },
  beforeEach: () => void onNavigate.mockClear(),
  render: (args) => (
    <Stack align="flex-start">
      <Text size="sm">Page with unsaved changes</Text>
      <Anchor href="/dashboard" onClick={onNavigate}>
        Dashboard
      </Anchor>
      <EntityLeaveGuard {...args} />
    </Stack>
  ),
} satisfies Meta<typeof EntityLeaveGuard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A link inside the app waits for the answer. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Dashboard" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Leave without saving?",
    });
    await expect(dialog).toHaveTextContent(
      /2 unsaved changes\. This browser keeps/,
    );
    await expect(onNavigate).not.toHaveBeenCalled();
  },
};

/** *Stay* has the focus and closes the dialog. */
export const Stay: Story = {
  play: async (context) => {
    await Default.play?.(context);
    const stay = screen.getByRole("button", { name: "Stay" });
    await waitFor(() => expect(stay).toHaveFocus());
    await context.userEvent.click(stay);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(onNavigate).not.toHaveBeenCalled();
  },
};

/** *Leave* goes on with the stopped click. */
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

/** The browser could not store the changes. */
export const NoBackup: Story = {
  args: { changeCount: 1, backup: "failed" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Dashboard" }));
    await expect(await screen.findByRole("dialog")).toHaveTextContent(
      "You have 1 unsaved change. There is no local backup",
    );
  },
};

/** The page has a tab that brings the changes back: nothing to ask. */
export const ComesBack: Story = {
  args: { comesBack: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Dashboard" }));
    await expect(onNavigate).toHaveBeenCalledOnce();
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};

/** Nothing unsaved: the link works at once. */
export const NoChanges: Story = {
  args: { changeCount: 0 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Dashboard" }));
    await expect(onNavigate).toHaveBeenCalledOnce();
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};
