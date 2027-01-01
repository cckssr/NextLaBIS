import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { FileChangeResult } from "@/lib/files/fileChanges";
import { MoveFileDialog } from "./MoveFileDialog.client";

const meta = {
  title: "Entities/Files/MoveFileDialog",
  component: MoveFileDialog,
  parameters: { docs: { story: { inline: false, height: "420px" } } },
  args: {
    opened: true,
    onClose: fn(),
    paths: ["/spectra/pl_595nm.csv"],
    folders: ["/images", "/spectra", "/spectra/raw"],
    onMove: fn(async (): Promise<FileChangeResult> => ({ ok: true })),
  },
} satisfies Meta<typeof MoveFileDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the list of folders, and returns their names. */
async function openList(userEvent: {
  click: (element: Element) => Promise<void>;
}) {
  await userEvent.click(
    await screen.findByRole("combobox", { name: "New folder" }),
  );
  const options = await screen.findAllByRole("option");
  return options.map(({ textContent }) => textContent);
}

/** Every folder is offered but the one in which the file is. */
export const Default: Story = {
  play: async ({ userEvent, args }) => {
    await expect(await openList(userEvent)).toEqual([
      "Top level",
      "images",
      "spectra/raw",
    ]);
    await userEvent.click(screen.getByRole("option", { name: "spectra/raw" }));
    await userEvent.click(screen.getByRole("button", { name: "Move" }));
    await expect(args.onMove).toHaveBeenCalledWith("/spectra/raw");
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const ToTheTopLevel: Story = {
  play: async ({ userEvent, args }) => {
    await openList(userEvent);
    await userEvent.click(screen.getByRole("option", { name: "Top level" }));
    await userEvent.click(screen.getByRole("button", { name: "Move" }));
    await expect(args.onMove).toHaveBeenCalledWith("");
  },
};

/** A folder cannot go into itself or a folder inside it. */
export const Folder: Story = {
  args: { paths: ["/spectra"] },
  play: async ({ userEvent }) => {
    await expect(await openList(userEvent)).toEqual(["images"]);
  },
};

/** Only folders into which all can go; what is there already stays. */
export const Several: Story = {
  args: { paths: ["/spectra/raw", "/images/a.png", "/notes.txt"] },
  play: async ({ userEvent }) => {
    await expect(
      await screen.findByText("3 items are in different folders."),
    ).toBeInTheDocument();
    await expect(await openList(userEvent)).toEqual([
      "Top level",
      "images",
      "spectra",
    ]);
  },
};

export const NoOtherFolder: Story = {
  args: { paths: ["/notes.txt"], folders: [] },
  play: async () => {
    await expect(
      await screen.findByText(/no other folder/),
    ).toBeInTheDocument();
    await expect(screen.getByRole("button", { name: "Move" })).toBeDisabled();
  },
};

/** Another user can have put a file there in the meantime. */
export const Refused: Story = {
  args: {
    onMove: fn(async (): Promise<FileChangeResult> => ({
      ok: false,
      error: "There is a file or folder with this name already.",
    })),
  },
  play: async ({ userEvent, args }) => {
    await openList(userEvent);
    await userEvent.click(screen.getByRole("option", { name: "images" }));
    await userEvent.click(screen.getByRole("button", { name: "Move" }));
    await expect(
      await screen.findByText(/with this name already/),
    ).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

export const LongPath: Story = {
  args: {
    paths: [
      `/${"measurement_series_2026/".repeat(5)}photoluminescence_595nm_room_temperature.csv`,
    ],
  },
};
