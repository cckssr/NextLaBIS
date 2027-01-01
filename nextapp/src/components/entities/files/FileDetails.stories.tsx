import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import { afsFiles } from "@/lib/mocks/entityShapes/entityShapeCases";
import { mockImageHref } from "@/lib/mocks/mockUploads";
import { FileDetails } from "./FileDetails.client";

const [spectrum, image] = afsFiles.filter(({ directory }) => !directory);

const meta = {
  title: "Entities/Files/FileDetails",
  component: FileDetails,
  args: { file: image, src: mockImageHref(), downloadHref: "/api/files" },
} satisfies Meta<typeof FileDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole("img")).toBeVisible());
    await expect(
      canvas.getByText("2.3 MB · Feb 13, 2026 · in spectra"),
    ).toBeVisible();
  },
};

export const NoImage: Story = {
  args: { file: spectrum, src: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Download" })).toBeVisible();
    await expect(canvas.queryByRole("img")).toBeNull();
  },
};

/** Files of datasets have no date. */
export const OnlyAName: Story = {
  args: { file: { path: "/a.csv", name: "a.csv" }, src: undefined },
};
