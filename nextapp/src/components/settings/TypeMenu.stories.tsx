import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { TypeMenu } from "./TypeMenu.client";

const meta = {
  title: "Settings/TypeMenu",
  component: TypeMenu,
  args: { code: "XRD", onDelete: fn() },
} satisfies Meta<typeof TypeMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for XRD" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Delete" }),
    );
    await expect(args.onDelete).toHaveBeenCalled();
  },
};

/** The item says why. */
export const CannotBeDeleted: Story = {
  args: { blockedBy: "used in 3 types" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    const reason = await screen.findByText("Not possible: used in 3 types");
    await waitFor(() => expect(reason).toBeVisible());
    await expect(screen.getByRole("menuitem")).toBeDisabled();
  },
};
