import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { PropertyDraftNotice } from "./PropertyDraftNotice.client";

const meta = {
  title: "Properties/Form/PropertyDraftNotice",
  component: PropertyDraftNotice,
  args: {
    savedAt: Date.parse("2026-02-28T17:42:00Z"),
    restorable: ["Sample name", "Particle size (nm)"],
    conflicts: [],
    dropped: [],
    onRestore: fn(),
    onDiscard: fn(),
  },
} satisfies Meta<typeof PropertyDraftNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Restore" }));
    await expect(args.onRestore).toHaveBeenCalledOnce();
    await userEvent.click(
      canvas.getByRole("button", { name: "Discard changes" }),
    );
    await expect(args.onDiscard).toHaveBeenCalledOnce();
  },
};

/** Someone else changed one of the properties in openBIS. */
export const Conflict: Story = { args: { conflicts: ["Sample name"] } };

/** Nothing can be restored, e.g. because the object is frozen now. */
export const NothingRestorable: Story = {
  args: {
    restorable: [],
    dropped: [
      { label: "Batch number", text: "BATCH_777" },
      {
        label: "Preparation notes",
        text: "Hot injection at 300 °C.\nShell grown with ZnS in 4 cycles. ".repeat(
          8,
        ),
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Restore" })).toBeNull();
  },
};
