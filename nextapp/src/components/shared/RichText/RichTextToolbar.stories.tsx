import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { expect, screen, waitFor } from "storybook/test";

import { RichTextToolbar } from "./RichTextToolbar.client";
import { clickIntoText, storedText, useStoryEditor } from "./useStoryEditor";

function ToolbarWithText({ text, label }: { text: string; label: string }) {
  const editor = useStoryEditor(text, label);
  return (
    editor && (
      <MantineEditor editor={editor} variant="subtle">
        <RichTextToolbar editor={editor} label={label} />
        <MantineEditor.Content />
      </MantineEditor>
    )
  );
}

const meta = {
  title: "Shared/RichText/RichTextToolbar",
  component: ToolbarWithText,
  args: { label: "Notes", text: "<p>Second run</p>" },
} satisfies Meta<typeof ToolbarWithText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The button at the start names the style at the cursor. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("Second run"));
    await userEvent.click(
      canvas.getByRole("button", { name: "Paragraph style: Text" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitemradio", { name: /Heading 2/ }),
    );
    await expect(
      await canvas.findByRole("button", { name: "Paragraph style: Heading 2" }),
    ).toBeVisible();
    await expect(storedText()).toBe("<h3>Second run</h3>");
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveFocus());
  },
};

/** Buttons of formats at the cursor are pressed. */
export const ActiveFormats: Story = {
  args: { text: "<ul><li><strong><i>Second run</i></strong></li></ul>" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("Second run"));
    for (const name of ["Bold", "Italic", "Bulleted list"]) {
      await waitFor(() =>
        expect(canvas.getByRole("button", { name })).toHaveAttribute(
          "aria-pressed",
          "true",
        ),
      );
    }
  },
};

/** In a table, the table button opens the commands for it. */
export const InsertAndChangeTable: Story = {
  args: { text: "" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Insert table" }),
    );
    await userEvent.keyboard("Run");
    await userEvent.click(
      await canvas.findByRole("button", { name: "Change table" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Delete column" }),
    );
    await waitFor(() =>
      expect(canvas.getAllByRole("columnheader")).toHaveLength(2),
    );
    await expect(storedText()).toMatch(
      /^<figure class="table"><table><thead><tr><th>/,
    );
  },
};

/** The menu at the end also changes the level of a list item, for tablets. */
export const MoreFormatting: Story = {
  args: { text: "<ul><li>one</li><li>two</li></ul>" },
  play: async ({ canvas, userEvent }) => {
    await clickIntoText(userEvent, await canvas.findByText("two"));
    await userEvent.click(
      canvas.getByRole("button", { name: "More formatting" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: /Indent list item/ }),
    );
    await expect(storedText()).toBe(
      "<ul><li>one<ul><li>two</li></ul></li></ul>",
    );
  },
};
