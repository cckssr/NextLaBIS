import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { permId } from "@/lib/mocks/entityBuilders";
import { mockUploadItems } from "@/lib/mocks/mockUploads";
import { resetOpenFolders } from "@/components/entities/files/useOpenFolder";
import { UploadFilesDialog } from "./UploadFilesDialog.client";

/**
 * Opened by [UploadFilesButton](?path=/docs/entities-upload-uploadfilesbutton--docs),
 * whose stories show the upload itself, and by
 * [FileDropArea](?path=/docs/entities-upload-filedroparea--docs).
 */
const meta = {
  title: "Entities/Upload/UploadFilesDialog",
  component: UploadFilesDialog,
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "420px" } },
  },
  beforeEach: resetOpenFolders,
  args: {
    opened: true,
    onClose: fn(),
    items: mockUploadItems("a.csv", "day_1/b.csv"),
    onItemsChange: fn(),
    owner: { kind: "OBJECT", permId: permId("20260212143005123-3001") },
    files: [],
  },
} satisfies Meta<typeof UploadFilesDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async () => {
    await expect(
      await screen.findByRole("button", { name: "Upload" }),
    ).toBeEnabled();
  },
};

export const Empty: Story = {
  args: { items: [] },
  play: async () => {
    await expect(
      await screen.findByRole("button", { name: "Upload" }),
    ).toBeDisabled();
  },
};
