import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { FileDragHandle } from "./FileDragHandle.client";

/**
 * In the rows of [FileTable](?path=/docs/entities-tables-filetable--docs),
 * whose stories show the dragging.
 */
const meta = {
  title: "Entities/Files/FileDragHandle",
  component: FileDragHandle,
  args: { name: "notes.txt", onDragStart: fn(), onClick: fn() },
} satisfies Meta<typeof FileDragHandle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The keyboard opens the dialog. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole("button", { name: "Move notes.txt" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
