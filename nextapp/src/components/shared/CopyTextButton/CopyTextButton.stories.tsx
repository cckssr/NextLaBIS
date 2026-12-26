import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  clipboardWrite,
  clipboardWriteText,
  stubClipboard,
} from "@/lib/mocks/clipboardStub";
import { CopyTextButton } from "./CopyTextButton.client";

const meta = {
  title: "Shared/CopyTextButton",
  component: CopyTextButton,
  args: {
    value: '{"excitationNm": 405}',
    label: "Copy JSON",
  },
} satisfies Meta<typeof CopyTextButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A click copies the whole value and shows "Copied" for a moment. */
export const Default: Story = {
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy JSON" }));
    await expect(
      await canvas.findByRole("button", { name: "Copied" }),
    ).toBeVisible();
    await expect(clipboardWriteText).toHaveBeenCalledWith(args.value);
  },
};

/** Formatted text is copied with its formatting and as plain text. */
export const WithFormatting: Story = {
  args: {
    value: "CO2",
    html: "<p>CO<sub>2</sub></p>",
    label: "Copy Evaluation",
  },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Copy Evaluation" }),
    );
    await canvas.findByRole("button", { name: "Copied" });
    const [item] = clipboardWrite.mock.calls[0][0];
    await expect(item.types).toEqual(["text/plain", "text/html"]);
  },
};

/** The browser refuses, e.g. on a page without https: the button says so. */
export const Refused: Story = {
  beforeEach: () => {
    const restore = stubClipboard();
    clipboardWriteText.mockRejectedValueOnce(new Error("Not allowed"));
    return restore;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy JSON" }));
    await expect(
      await canvas.findByRole("button", {
        name: "The browser does not allow copying",
      }),
    ).toBeVisible();
  },
};

/** Nothing to copy: the button is disabled. */
export const Empty: Story = {
  args: { value: null },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Copy JSON" }),
    ).toBeDisabled();
  },
};
