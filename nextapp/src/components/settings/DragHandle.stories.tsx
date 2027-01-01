import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { DragHandle } from "./DragHandle.client";

/** Part of the rows that `useRowDrag` sorts. */
const meta = {
  title: "Settings/DragHandle",
  component: DragHandle,
  args: { id: "WAVELENGTH", name: "Wavelength", onStep: fn() },
} satisfies Meta<typeof DragHandle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The arrow keys do the same as dragging. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole("button", { name: "Move Wavelength" }).focus();
    await userEvent.keyboard("{ArrowUp}{ArrowDown}");
    await expect(args.onStep).toHaveBeenNthCalledWith(1, -1);
    await expect(args.onStep).toHaveBeenNthCalledWith(2, 1);
  },
};
