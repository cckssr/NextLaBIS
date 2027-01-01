import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { UploadPathInput } from "./UploadPathInput.client";

/** A row of [UploadFiles](?path=/docs/entities-upload-uploadfiles--docs). */
const meta = {
  title: "Entities/Upload/UploadPathInput",
  component: UploadPathInput,
  args: {
    path: "day_1/a&b.csv",
    taken: ["day_1/a&b.csv", "log.txt"],
    onDone: fn(),
  },
} satisfies Meta<typeof UploadPathInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, "day_1/ab.csv{Enter}");
    await expect(args.onDone).toHaveBeenLastCalledWith("day_1/ab.csv");
  },
};

export const Escaped: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("textbox"), "x{Escape}");
    await expect(args.onDone).toHaveBeenLastCalledWith("day_1/a&b.csv");
  },
};

/** Two files cannot have the same path. */
export const Taken: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "log.txt{Enter}");
    await expect(canvas.getByText(/has this path/)).toBeVisible();
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};
