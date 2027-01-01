import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { mockImageHref } from "@/lib/mocks/mockUploads";
import { FilePreviewDialog } from "./FilePreviewDialog.client";

const mapFile = {
  path: "/spectra/pl_map.tiff",
  name: "pl_map.tiff",
  size: 2_310_400,
};

const meta = {
  title: "Entities/Files/FilePreviewDialog",
  component: FilePreviewDialog,
  parameters: { docs: { story: { inline: false, height: "560px" } } },
  args: {
    opened: true,
    onClose: fn(),
    file: mapFile,
    src: mockImageHref(),
    downloadHref: "/api/files?path=pl_map.tiff",
  },
} satisfies Meta<typeof FilePreviewDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args }) => {
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "pl_map.tiff" })).toBeVisible(),
    );
    await expect(
      screen.getByRole("link", { name: "Download original" }),
    ).toHaveAttribute("href", args.downloadHref);
  },
};

/** openBIS cannot show every image, e.g. a damaged one. */
export const NotShown: Story = {
  args: { src: "data:image/png,damaged" },
  play: async () => {
    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "This file cannot be shown.",
    );
    await expect(screen.queryByRole("img")).toBeNull();
  },
};

export const LongName: Story = {
  args: {
    file: { ...mapFile, name: `${"photoluminescence_".repeat(8)}595nm.png` },
  },
};
