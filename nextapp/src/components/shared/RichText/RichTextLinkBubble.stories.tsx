import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { expect, fn, waitFor } from "storybook/test";

import { elnObjectAddress } from "@/lib/richText/objectLink";
import { RichTextLinkBubble } from "./RichTextLinkBubble.client";
import { placeCursorIn, storedText, useStoryEditor } from "./useStoryEditor";

function BubbleWithText({
  text,
  onEdit,
}: {
  text: string;
  onEdit: () => void;
}) {
  const editor = useStoryEditor(text, "Notes");
  return (
    editor && (
      <MantineEditor editor={editor} variant="subtle" mih={120}>
        <MantineEditor.Content />
        <RichTextLinkBubble editor={editor} onEdit={onEdit} />
      </MantineEditor>
    )
  );
}

const meta = {
  title: "Shared/RichText/RichTextLinkBubble",
  component: BubbleWithText,
  args: {
    text: '<p>Compare with the <a href="https://example.org/dsc">reference curve</a>.</p>',
    onEdit: fn(),
  },
} satisfies Meta<typeof BubbleWithText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Appears when the cursor is in the link. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await canvas.findByText("reference curve");
    await expect(
      canvas.queryByRole("group", { name: "Link at the cursor" }),
    ).toBeNull();
    placeCursorIn("reference curve");
    await expect(
      await canvas.findByRole("link", { name: "https://example.org/dsc" }),
    ).toHaveAttribute("target", "_blank");
    await userEvent.click(canvas.getByRole("button", { name: "Edit link" }));
    await expect(args.onEdit).toHaveBeenCalledOnce();
  },
};

/** A link to an object in the ELN leads to its page here. */
export const ObjectLink: Story = {
  args: {
    text: `<p>Used <a href="${elnObjectAddress("20240115093015001-5001")}">reference curve</a></p>`,
  },
  play: async ({ canvas }) => {
    await canvas.findByText("reference curve");
    placeCursorIn("reference curve");
    await expect(
      await canvas.findByRole("link", {
        name: "Open object",
      }),
    ).toHaveAttribute("href", "/object/20240115093015001-5001");
  },
};

/** The text stays. */
export const Remove: Story = {
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText("reference curve");
    placeCursorIn("reference curve");
    await userEvent.click(
      await canvas.findByRole("button", { name: "Remove link" }),
    );
    await expect(storedText()).toBe("<p>Compare with the reference curve.</p>");
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Edit link" })).toBeNull(),
    );
  },
};

/** A long address is cut off; the buttons stay. */
export const LongAddress: Story = {
  args: {
    text: `<p><a href="https://example.org/${"measurements/".repeat(12)}">reference curve</a></p>`,
  },
  play: async ({ canvas }) => {
    await canvas.findByText("reference curve");
    placeCursorIn("reference curve");
    await expect(
      await canvas.findByRole("button", { name: "Remove link" }),
    ).toBeVisible();
  },
};
