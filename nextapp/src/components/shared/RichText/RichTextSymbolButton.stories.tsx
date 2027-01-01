import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { expect, screen, waitFor } from "storybook/test";

import { RichTextSymbolButton } from "./RichTextSymbolButton.client";
import { useStoryEditor } from "./useStoryEditor";

function SymbolButtonWithText({ text }: { text: string }) {
  const editor = useStoryEditor(text, "Notes");
  return (
    editor && (
      <MantineEditor editor={editor} variant="subtle">
        <RichTextSymbolButton editor={editor} />
        <MantineEditor.Content />
      </MantineEditor>
    )
  );
}

const meta = {
  title: "Shared/RichText/RichTextSymbolButton",
  component: SymbolButtonWithText,
  args: { text: "<p>300 </p>" },
} satisfies Meta<typeof SymbolButtonWithText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Inserts the symbol at the cursor and goes on in the text. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const text = await canvas.findByRole("textbox", { name: "Notes" });
    await userEvent.click(text);
    await userEvent.click(
      canvas.getByRole("button", { name: "Insert symbol" }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Micro" }));
    await waitFor(() => expect(text).toHaveFocus());
    await userEvent.keyboard("m");
    await expect(text).toHaveTextContent("µm");
  },
};

/** The open list; every symbol has a name for screen readers. */
export const Opened: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Insert symbol" }),
    );
    const symbol = await screen.findByRole("button", { name: "Degree" });
    await waitFor(() => expect(symbol).toBeVisible());
  },
};
