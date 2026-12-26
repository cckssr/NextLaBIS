import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  richTextElnFormats,
  richTextImported,
  richTextReport,
} from "@/lib/mocks/mockRichText";
import { RichTextView } from "./RichTextView";

const meta = {
  title: "Shared/RichText/RichTextView",
  component: RichTextView,
  args: { value: richTextReport },
} satisfies Meta<typeof RichTextView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Headings, lists, a table, an image with caption, and a link. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "reference curve" });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  },
};

/** Colours, sizes, markers, alignment, a quote, and media, which is a link. */
export const ElnFormats: Story = {
  args: { value: richTextElnFormats },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: /hot-injection/ }),
    ).toBeVisible();
    await expect(getComputedStyle(canvas.getByText("Centred")).textAlign).toBe(
      "center",
    );
  },
};

/** HTML the ELN editor does not know is shown as well. */
export const FromScript: Story = { args: { value: richTextImported } };

/** Without markup: shown as typed, with its lines. */
export const PlainText: Story = {
  args: { value: "Store at T<300 K.\nKeep dry.\n\nOpen under nitrogen." },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Store at T<300 K\./)).toBeVisible();
  },
};

/** Scripts, event handlers, and styles that cover the page are removed. */
export const HarmfulHtml: Story = {
  args: {
    value:
      '<p style="position:fixed;color:teal" onclick="alert(1)">Text</p><img src="x" onerror="alert(1)" alt="Missing image"><script>alert(1)</script><a href="javascript:alert(1)">No link</a>',
  },
  play: async ({ canvas, canvasElement }) => {
    const text = canvas.getByText("Text");
    await expect(text).not.toHaveAttribute("onclick");
    await expect(getComputedStyle(text).position).toBe("static");
    await expect(canvasElement.querySelector("script")).toBeNull();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

/** Tables and images stay within a narrow container. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector("div[style]") as HTMLElement;
    await expect(box.scrollWidth).toBeLessThanOrEqual(280);
  },
};
