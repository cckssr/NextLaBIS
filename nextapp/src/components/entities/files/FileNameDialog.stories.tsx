import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { FileChangeResult } from "@/lib/files/fileChanges";
import { FileNameDialog } from "./FileNameDialog.client";

const meta = {
  title: "Entities/Files/FileNameDialog",
  component: FileNameDialog,
  parameters: { docs: { story: { inline: false, height: "320px" } } },
  args: {
    opened: true,
    onClose: fn(),
    title: "Rename file",
    action: "Rename",
    name: "pl_595nm.csv",
    taken: ["pl_595nm.csv", "pl_620nm.csv"],
    onSave: fn(async (): Promise<FileChangeResult> => ({ ok: true })),
  },
} satisfies Meta<typeof FileNameDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const nameField = () => screen.findByRole("textbox", { name: "Name" });

/** The name is selected without its extension, so typing keeps the latter. */
export const Default: Story = {
  play: async ({ userEvent, args }) => {
    const field = await nameField();
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard("pl_600nm{Enter}");
    await waitFor(() =>
      expect(args.onSave).toHaveBeenCalledWith("pl_600nm.csv"),
    );
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const NewFolder: Story = {
  args: { title: "New folder", action: "Create", name: undefined },
  play: async ({ userEvent, args }) => {
    await nameField();
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(screen.getByText("Enter a name")).toBeVisible());
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** Errors show on leaving the field, before anything is sent. */
export const RefusedNames: Story = {
  play: async ({ userEvent, args }) => {
    const field = await nameField();
    await userEvent.clear(field);
    await userEvent.type(field, "pl_620nm.csv");
    await userEvent.tab();
    await waitFor(() =>
      expect(screen.getByText(/with this name already/)).toBeVisible(),
    );
    await userEvent.clear(field);
    await userEvent.type(field, "pl*.csv");
    await userEvent.tab();
    await expect(await screen.findByText(/does not accept \*/)).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** What the server refuses can be corrected. */
export const Refused: Story = {
  args: {
    onSave: fn(async (): Promise<FileChangeResult> => ({
      ok: false,
      error: "You may not change the files, or they are frozen.",
    })),
  },
  play: async ({ userEvent, args }) => {
    const field = await nameField();
    await userEvent.type(field, "x{Enter}");
    await expect(await screen.findByText(/they are frozen/)).toBeVisible();
    await expect(field).toBeEnabled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

/** An unchanged name only closes the dialog. */
export const Unchanged: Story = {
  play: async ({ userEvent, args }) => {
    await nameField();
    await userEvent.click(screen.getByRole("button", { name: "Rename" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};
