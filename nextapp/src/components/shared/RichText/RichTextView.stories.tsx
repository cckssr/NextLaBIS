import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  richTextElnFormats,
  richTextImported,
  richTextReport,
} from "@/lib/mocks/mockRichText";
import { RichTextNavigationContext } from "./richTextNavigation";
import { RichTextView } from "./RichTextView.client";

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

const navigate = fn();

/**
 * A link to an object in the ELN opens its page here, in the same tab: with
 * or without the server in the address. Another server stays another page.
 */
export const ObjectLink: Story = {
  args: {
    value: ["", "https://openbis.example.org", "https://other.example.org"]
      .map(
        (origin, index) =>
          `<p>Used <a href="${origin}/openbis/webapp/eln-lims/?menuUniqueId=null&amp;viewName=showViewSamplePageFromPermId&amp;viewData=20240115093015001-5001">batch ${index + 1}</a></p>`,
      )
      .join(""),
  },
  decorators: [
    (Story) => (
      <RichTextNavigationContext
        value={{ openbisOrigin: "https://openbis.example.org", navigate }}
      >
        <Story />
      </RichTextNavigationContext>
    ),
  ],
  beforeEach: () => void navigate.mockClear(),
  play: async ({ canvas, userEvent }) => {
    for (const name of ["batch 1", "batch 2"]) {
      const link = canvas.getByRole("link", { name });
      await expect(link).not.toHaveAttribute("target");
      await userEvent.click(link);
      await expect(navigate).toHaveBeenLastCalledWith(
        "/object/20240115093015001-5001",
      );
    }
    await expect(navigate).toHaveBeenCalledTimes(2);
    await expect(canvas.getByRole("link", { name: "batch 3" })).toHaveAttribute(
      "target",
      "_blank",
    );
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
