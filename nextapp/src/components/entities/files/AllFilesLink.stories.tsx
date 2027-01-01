import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { AllFilesLink } from "./AllFilesLink.client";
import { resetOpenFolders } from "./useOpenFolder";

const meta = {
  title: "Entities/Files/AllFilesLink",
  component: AllFilesLink,
  parameters: { nextjs: { appDirectory: true } },
  beforeEach: resetOpenFolders,
  args: { kind: "OBJECT", permId: "20240115093015001-5001" },
} satisfies Meta<typeof AllFilesLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link")).toHaveAttribute(
      "href",
      "/object/20240115093015001-5001/files",
    );
  },
};

/** The list of a dataset starts in a folder. */
export const InAFolder: Story = {
  args: { kind: "DATASET", firstFolder: "/original/DEFAULT" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link")).toHaveAttribute(
      "href",
      "/dataset/20240115093015001-5001/files/original/DEFAULT",
    );
  },
};
