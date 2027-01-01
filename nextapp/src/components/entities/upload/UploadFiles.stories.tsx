import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { findUploadErrors, renameRefusedItems } from "@/lib/files/uploadItems";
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
        errors={args.errors && findUploadErrors(items, "ENTITY", ["taken.csv"])}
        onRenameRefused={() =>
          setItems(renameRefusedItems(items, "ENTITY", ["taken.csv"]))
        }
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

/** A folder in which only the system has put a file. */
export const FolderWithoutFiles: Story = {
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    await userEvent.upload(
      canvasElement.querySelector<HTMLInputElement>("[webkitdirectory]")!,
      mockFile(".DS_Store"),
    );
    await expect(
      await canvas.findByText(/^There is no file to upload/),
    ).toBeVisible();
    await expect(args.onChange).not.toHaveBeenCalled();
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

/** All at once: other characters become `_`, and a taken name gets a number. */
export const RenamedAutomatically: Story = {
  args: { ...Refused.args, error: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Rename automatically" }),
    );
    await expect(canvas.getByText("a_b.csv")).toBeVisible();
    await expect(canvas.getByText("was a&b.csv")).toBeVisible();
    await expect(canvas.getByText("taken_2.csv")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Rename automatically" }),
    ).toBeNull();
  },
};

export const RefusedRemoved: Story = {
  args: { ...Refused.args, error: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove 2 files" }),
    );
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1);
    await expect(canvas.getByText("good.csv")).toBeVisible();
  },
};

/** One refused file gets a name from the user. */
export const RenamedByHand: Story = {
  args: { ...Refused.args, error: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Rename a&b.csv" }),
    );
    const input = canvas.getByRole("textbox", { name: "New path of a&b.csv" });
    await userEvent.clear(input);
    await userEvent.type(input, "ab.csv{Enter}");
    await expect(canvas.getByText("ab.csv")).toBeVisible();
    await expect(canvas.getByText("was a&b.csv")).toBeVisible();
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
