import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { VisuallyHidden } from "@mantine/core";
import { expect, fn } from "storybook/test";

import { richTextImported, richTextReport } from "@/lib/mocks/mockRichText";
import { RichTextEditor } from "./RichTextEditor.client";

/**
 * The part of
 * [RichTextInput](?path=/docs/shared-richtext-richtextinput--docs) that loads
 * on demand; the behaviour is tested there.
 */
const meta = {
  title: "Shared/RichText/RichTextEditor",
  component: RichTextEditor,
  args: {
    id: "notes",
    label: "Notes",
    labelledBy: "notes-label",
    value: richTextReport,
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <>
        <VisuallyHidden id="notes-label">Notes</VisuallyHidden>
        <Story />
      </>
    ),
  ],
} satisfies Meta<typeof RichTextEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("textbox", { name: "Notes" }),
    ).toHaveAttribute("aria-multiline", "true");
  },
};

/** Opened only after the user agrees to lose the code in it. */
export const FormattingAtRisk: Story = { args: { value: richTextImported } };
