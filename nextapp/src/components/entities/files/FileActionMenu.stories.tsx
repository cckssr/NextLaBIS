import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { FileActionMenu } from "./FileActionMenu.client";

const meta = {
  title: "Entities/Files/FileActionMenu",
  component: FileActionMenu,
  parameters: { docs: { story: { inline: false, height: "220px" } } },
  args: {
    name: "pl_595nm.csv",
    downloadHref: "/api/files?path=pl_595nm.csv",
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
    const download = await screen.findByRole("menuitem", { name: "Download" });
    await waitFor(() => expect(download).toBeVisible());
    await expect(download).toHaveAttribute("href", args.downloadHref);
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};

/** openBIS has no download of a whole folder. */
export const Folder: Story = {
  args: { name: "spectra", downloadHref: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await waitFor(() =>
      expect(screen.getByRole("menuitem", { name: "Move" })).toBeVisible(),
    );
    await expect(
      screen.queryByRole("menuitem", { name: "Download" }),
    ).toBeNull();
  },
};
