import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { ConfirmDialog } from "./ConfirmDialog.client";

const meta = {
  title: "Settings/ConfirmDialog",
  component: ConfirmDialog,
  args: {
    title: "Delete group",
    children: "Delete MAGNETISM? This cannot be undone.",
    action: "Delete for good",
    opened: true,
    onClose: fn(),
    onConfirm: fn(async (): Promise<TypeChangeResult> => ({
      ok: true,
      code: "MAGNETISM",
    })),
    onDone: fn(),
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(
      dialog.getByRole("button", { name: "Delete for good" }),
    );
    await expect(args.onDone).toHaveBeenCalledOnce();
  },
};

/** The action can be taken back, so its button is not red. */
export const Harmless: Story = {
  args: {
    title: "Activate user",
    children: "Dr. Brown can sign in again.",
    action: "Activate",
    isDangerous: false,
  },
};

export const Refused: Story = {
  args: {
    onConfirm: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError: "You do not have the right to make this change.",
    })),
  },
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(
      dialog.getByRole("button", { name: "Delete for good" }),
    );
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "do not have the right",
    );
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};
