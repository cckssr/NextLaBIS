import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { TagsDialog } from "./TagsDialog.client";

const meta = {
  title: "Entities/Actions/TagsDialog",
  component: TagsDialog,
  parameters: { docs: { story: { inline: false, height: "420px" } } },
  args: {
    tags: ["CdSe", "2024-Q1"],
    opened: true,
    onClose: fn(),
    onSave: fn(async (): Promise<EntityActionResult> => ({ ok: true })),
    loadOwnTags: async () => ["2024-Q1", "CdSe", "reference", "to-check"],
  },
} satisfies Meta<typeof TagsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The dialog is outside the canvas. */
const findDialog = async () => within(await screen.findByRole("dialog"));
const getInput = (dialog: Awaited<ReturnType<typeof findDialog>>) =>
  dialog.getByLabelText("Your tags", { selector: "input" });

/** A tag is typed, another one chosen; only the changes are saved. */
export const Default: Story = {
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await expect(dialog.getByText(/only you see them/)).toBeVisible();
    const input = getInput(dialog);
    // The last tag goes.
    await userEvent.click(input);
    await userEvent.keyboard("{Backspace}");
    await userEvent.type(input, "new ");
    await userEvent.type(input, "ref");
    await userEvent.click(
      await screen.findByRole("option", { name: "reference" }),
    );
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({
      add: ["new", "reference"],
      remove: ["2024-Q1"],
    });
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const Empty: Story = { args: { tags: [] } };

/** The tag counts, although the user did not press Enter after it. */
export const UnfinishedTag: Story = {
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await userEvent.type(getInput(dialog), "typed");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({
      add: ["typed"],
      remove: [],
    });
  },
};

/** openBIS allows no slashes. */
export const InvalidTag: Story = {
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await userEvent.type(getInput(dialog), "a/b{Enter}");
    await expect(
      await dialog.findByText(/cannot contain spaces, commas, or slashes/),
    ).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** The dialog stays open with the input, and says why it did not work. */
export const Refused: Story = {
  args: {
    onSave: fn(async (): Promise<EntityActionResult> => ({
      ok: false,
      error: "This no longer exists in openBIS, or you may not see it.",
    })),
  },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await userEvent.type(getInput(dialog), "new{Enter}");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(await dialog.findByText(/no longer exists/)).toBeVisible();
    await expect(dialog.getByText("new")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

/** The server failed: the code leads to the entry in its log. */
export const ServerError: Story = {
  args: {
    onSave: fn(async (): Promise<EntityActionResult> => ({
      ok: false,
      error:
        "No answer from openBIS. Reload the page to see whether it was done.",
      errorCode: "4f9c02e1",
    })),
  },
  play: async ({ userEvent }) => {
    const dialog = await findDialog();
    await userEvent.type(getInput(dialog), "new{Enter}");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(await dialog.findByText("4f9c02e1")).toBeVisible();
    // Typing again is a new try.
    await userEvent.type(getInput(dialog), "x");
    await expect(dialog.queryByText("4f9c02e1")).toBeNull();
  },
};

/** Without suggestions, tags can still be typed. */
export const SuggestionsFailed: Story = {
  args: { loadOwnTags: () => Promise.reject(new Error("HTTP status 502")) },
};

/** Many tags, and a long one, stay inside the dialog. */
export const ManyTags: Story = {
  args: {
    tags: [
      ...Array.from({ length: 20 }, (_, i) => `measurement-series-${i}`),
      "x".repeat(100),
    ],
  },
};
