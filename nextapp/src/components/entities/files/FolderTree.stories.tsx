import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";

import { FolderTree } from "./FolderTree.client";

const meta = {
  title: "Entities/Files/FolderTree",
  component: FolderTree,
  args: {
    folders: ["/images", "/spectra", "/spectra/raw", "/spectra/raw/day_1"],
    folder: "",
    hrefOf: (folder) => `#${folder}`,
    onOpen: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 220 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FolderTree>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A click opens a folder, and shows those in it. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole("link", { name: "All files" }),
    ).toHaveAttribute("aria-current", "true");
    await userEvent.click(canvas.getByRole("link", { name: "spectra" }));
    await expect(args.onOpen).toHaveBeenCalledWith("/spectra");
    await waitFor(() =>
      expect(canvas.getByRole("link", { name: "raw" })).toBeVisible(),
    );
  },
};

/** The way to the open folder always shows. */
export const DeepFolder: Story = {
  args: { folder: "/spectra/raw/day_1" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "day_1" })).toBeVisible();
  },
};

export const LongNames: Story = {
  args: {
    folders: [
      "/measurement_series_2026_with_a_long_name",
      "/measurement_series_2026_with_a_long_name/photoluminescence_595nm",
    ],
    folder: "/measurement_series_2026_with_a_long_name",
  },
};
