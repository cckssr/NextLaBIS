import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { PropertyCopyButton } from "./PropertyCopyButton.client";

const meta = {
  title: "Properties/Building blocks/PropertyCopyButton",
  component: PropertyCopyButton,
  args: {
    value: '{"excitationNm": 405}',
    label: "Copy JSON",
  },
} satisfies Meta<typeof PropertyCopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Stands in for the clipboard, which headless test browsers deny. */
const writeText = fn(async () => {});

/** A click copies the whole value and shows "Copied" for a moment. */
export const Default: Story = {
  beforeEach: () => {
    writeText.mockClear();
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    return () => {
      if (original) Object.defineProperty(navigator, "clipboard", original);
      else delete (navigator as { clipboard?: Clipboard }).clipboard;
    };
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy JSON" }));
    await expect(
      await canvas.findByRole("button", { name: "Copied" }),
    ).toBeVisible();
    await expect(writeText).toHaveBeenCalledWith(args.value);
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
