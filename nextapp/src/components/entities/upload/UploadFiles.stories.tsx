import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { findUploadErrors } from "@/lib/files/uploadItems";
import { mockFile, mockUploadItems } from "@/lib/mocks/mockUploads";
import { UploadFiles } from "./UploadFiles.client";

const meta = {
  title: "Entities/Upload/UploadFiles",
  component: UploadFiles,
  args: { items: [], onChange: fn() },
  // The component shows what it is given.
  render: function Render(args) {
    const [items, setItems] = useState(args.items);
    return (
      <UploadFiles
        {...args}
        items={items}
        onChange={(next) => {
          setItems(next);
          args.onChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof UploadFiles>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Files are chosen; one with the same path replaces the earlier one. */
export const Empty: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input = canvasElement.querySelector<HTMLInputElement>(
      "input[type=file]:not([webkitdirectory])",
    )!;
    await userEvent.upload(input, [mockFile("a.csv"), mockFile("b.csv")]);
    await expect(await canvas.findByText("2 files, 2.4 kB")).toBeVisible();
    await userEvent.upload(input, mockFile("a.csv", 5_000));
    await expect(await canvas.findByText("2 files, 6.2 kB")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Remove a.csv" }));
    await expect(canvas.queryByText("a.csv")).toBeNull();
  },
};

/** Files of a folder keep their path. */
export const Chosen: Story = {
  args: {
    items: mockUploadItems("spectra/run 1.csv", "spectra/run 2.csv", "log.txt"),
  },
};

/** What openBIS would refuse comes first. */
export const Refused: Story = {
  args: {
    items: mockUploadItems("good.csv", "a&b.csv", "taken.csv"),
    errors: findUploadErrors(
      mockUploadItems("good.csv", "a&b.csv", "taken.csv"),
      "ENTITY",
      ["taken.csv"],
    ),
    error: "2 files cannot be uploaded. Remove or rename them.",
  },
  play: async ({ canvas }) => {
    const [first, second, last] = canvas.getAllByRole("listitem");
    await expect(first).toHaveTextContent(/does not accept &/);
    await expect(second).toHaveTextContent(/with this name already/);
    await expect(last).toHaveTextContent("good.csv");
  },
};

/** The files cannot be changed while they are sent. */
export const Uploading: Story = {
  args: {
    items: mockUploadItems("raw.tif", "log.txt"),
    progress: { sent: 52_000, total: 144_600, files: 1 },
    onCancel: fn(),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "1 of 2 files uploaded",
    );
    await expect(canvas.queryByRole("button", { name: /Remove/ })).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Cancel upload" }),
    );
    await expect(args.onCancel).toHaveBeenCalledOnce();
  },
};

/** It is too late to cancel. */
export const Storing: Story = {
  args: {
    items: mockUploadItems("raw.tif"),
    progress: { sent: 48_200, total: 48_200, files: 1 },
    onCancel: fn(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/storing/);
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** Long paths wrap, and only the first files are listed. */
export const ManyFilesAndLongPaths: Story = {
  args: {
    items: mockUploadItems(
      `${"long_folder_name_".repeat(12)}/${"x".repeat(180)}.csv`,
      ...Array.from({ length: 400 }, (_, i) => `series/frame_${i}.tif`),
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("And 351 more")).toBeVisible();
  },
};
