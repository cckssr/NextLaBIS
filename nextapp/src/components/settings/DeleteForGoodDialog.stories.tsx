import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { mockTrash } from "@/lib/mocks/mockTrash";
import type { FinalDeletionResult } from "@/lib/trash/trash";
import { DeleteForGoodDialog } from "./DeleteForGoodDialog.client";

const [collection, objects, dataset] = mockTrash;

const meta = {
  title: "Settings/DeleteForGoodDialog",
  component: DeleteForGoodDialog,
  args: {
    entries: [dataset],
    all: mockTrash,
    opened: true,
    onClose: fn(),
    onDelete: fn(async (): Promise<FinalDeletionResult> => ({ ok: true })),
    onDone: fn(),
  },
} satisfies Meta<typeof DeleteForGoodDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneEntity: Story = {
  play: async ({ args, userEvent }) => {
    const button = await screen.findByRole("button", {
      name: "Delete for good",
    });
    await expect(button).toBeDisabled();
    await userEvent.type(
      screen.getByLabelText(/^Type the code/),
      "20260214093012345-812",
    );
    await userEvent.click(button);
    await expect(args.onDelete).toHaveBeenCalledWith("30");
    await expect(args.onDone).toHaveBeenCalledWith([dataset]);
  },
};

/** One entry can have several entities. */
export const Several: Story = {
  args: { entries: [collection, objects] },
  play: async () => {
    const input = await screen.findByLabelText(/deleted entities, 4, /);
    await waitFor(() => expect(input).toBeVisible());
  },
};

/** openBIS would delete nothing without the dataset, so the user decides. */
export const SomethingBelongsToIt: Story = {
  args: {
    entries: [objects],
    onDelete: fn(async (...ids: string[]): Promise<FinalDeletionResult> =>
      ids.includes("30")
        ? { ok: true }
        : {
            ok: false,
            error: "Something else in the trash belongs to it.",
            blockedBy: ["30"],
          },
    ),
  },
  play: async ({ args, userEvent }) => {
    await userEvent.type(await screen.findByLabelText(/^Type the/), "3");
    await userEvent.click(
      screen.getByRole("button", { name: "Delete for good" }),
    );
    await expect(await screen.findByText(/has to go as well/)).toBeVisible();
    await expect(screen.getByText("20260214093012345-812")).toBeVisible();
    await expect(args.onDone).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/entities, 4, /), "4");
    await userEvent.click(
      screen.getByRole("button", { name: "Delete for good" }),
    );
    await expect(args.onDelete).toHaveBeenLastCalledWith("41", "30");
    await expect(args.onDone).toHaveBeenCalledWith([objects, dataset]);
  },
};

/** Somebody else has deleted it, and the user may not see that. */
export const BlockedByHidden: Story = {
  args: {
    onDelete: fn(async (): Promise<FinalDeletionResult> => ({
      ok: false,
      error: "Something else in the trash belongs to it.",
      blockedBy: ["99"],
    })),
  },
  play: async ({ userEvent }) => {
    await userEvent.type(
      await screen.findByLabelText(/^Type the code/),
      "20260214093012345-812",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Delete for good" }),
    );
    await expect(await screen.findByText(/not in your list/)).toBeVisible();
  },
};
