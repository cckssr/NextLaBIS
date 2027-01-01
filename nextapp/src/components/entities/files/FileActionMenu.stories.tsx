import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { FileActionMenu } from "./FileActionMenu.client";

const meta = {
  title: "Entities/Files/FileActionMenu",
  component: FileActionMenu,
  parameters: { docs: { story: { inline: false, height: "220px" } } },
  args: {
    name: "pl_595nm.csv",
    onRename: fn(),
    onMove: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof FileActionMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for pl_595nm.csv" }),
    );
    const remove = await screen.findByRole("menuitem", { name: "Delete" });
    await waitFor(() => expect(remove).toBeVisible());
    await userEvent.click(remove);
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};
