import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { UndoNotice } from "./UndoNotice.client";

const meta = {
  title: "Settings/UndoNotice",
  component: UndoNotice,
  args: {
    text: "Dr. Doe removed from MAGNETISM",
    onUndo: fn(async (): Promise<TypeChangeResult> => ({
      ok: true,
      code: "MAGNETISM",
    })),
  },
} satisfies Meta<typeof UndoNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(await canvas.findByText("Undone")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** The button stays for another try. */
export const Refused: Story = {
  args: {
    onUndo: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError: "You do not have the right to make this change.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeEnabled();
  },
};

export const LongText: Story = {
  args: {
    text: "Maximiliane Alexandra von Hohenberg-Wittenstein removed from MAGNETOMETRY_AND_LOW_TEMPERATURE_PHYSICS",
  },
};
