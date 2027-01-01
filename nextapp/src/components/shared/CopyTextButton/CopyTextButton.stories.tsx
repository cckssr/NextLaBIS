import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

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

/** A click copies the whole value, and shows and announces "Copied" for a moment. */
export const Default: Story = {
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy JSON" }));
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("Copied"),
    );
    await waitFor(() =>
      expect(screen.getByRole("tooltip")).toHaveTextContent("Copied"),
    );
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
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("Copied"),
    );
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
      await canvas.findByText("The browser does not allow copying", {
        selector: "[role=status]",
      }),
    ).toBeInTheDocument();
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
