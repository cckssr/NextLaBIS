import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { mockUploadItems } from "@/lib/mocks/mockUploads";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { NewDatasetFiles } from "./NewDatasetFiles.client";

const meta = {
  title: "Entities/Create/NewDatasetFiles",
  component: NewDatasetFiles,
  parameters: { nextjs: { appDirectory: true } },
  args: { value: [], onChange: fn(), progress: null, onCancel: fn() },
  render: function Render(args) {
    const [files, setFiles] = useState(args.value);
    return (
      <EntityEditProvider
        initialMode="edit"
        onSave={async () => ({ ok: true })}
        saveLabel="Create"
      >
        <NewDatasetFiles {...args} value={files} onChange={setFiles} />
      </EntityEditProvider>
    );
  },
} satisfies Meta<typeof NewDatasetFiles>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Without files there is no dataset. */
export const Missing: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(canvas.getByText("Choose at least one file")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Choose files" }),
    ).toHaveFocus();
  },
};

/** Datasets accept names that objects do not. */
export const Chosen: Story = {
  args: { value: mockUploadItems("a&b.csv", "log.txt") },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
};

/** The data store would lose files with a backslash in the name. */
export const Refused: Story = {
  args: { value: mockUploadItems("a\\b.csv", "log.txt") },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/1 file cannot be uploaded/)).toBeVisible();
  },
};
