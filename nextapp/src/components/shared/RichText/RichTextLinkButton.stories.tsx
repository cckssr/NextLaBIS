import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { expect, screen, waitFor } from "storybook/test";

import { RichTextLinkButton } from "./RichTextLinkButton.client";
import { storedText, useStoryEditor } from "./useStoryEditor";

function LinkButtonWithText({ text }: { text: string }) {
  const editor = useStoryEditor(text, "Notes");
  return (
    editor && (
      <MantineEditor editor={editor} variant="subtle">
        <RichTextLinkButton editor={editor} title="Link (Ctrl+K)" />
        <MantineEditor.Content />
      </MantineEditor>
    )
  );
}

const meta = {
  title: "Shared/RichText/RichTextLinkButton",
  component: LinkButtonWithText,
  args: { text: "<p>reference</p>" },
} satisfies Meta<typeof LinkButtonWithText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Links the selected text; `https://` is added. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.dblClick(await canvas.findByText("reference"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Web address" }),
      "www.example.org{Enter}",
    );
    await expect(storedText()).toBe(
      '<p><a href="https://www.example.org">reference</a></p>',
    );
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Notes" })).toHaveFocus(),
    );
  },
};

/** Something that is no address is not applied. */
export const InvalidAddress: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.dblClick(await canvas.findByText("reference"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Web address" }),
      "javascript:alert(1){Enter}",
    );
    await expect(await screen.findByText(/Enter a web address/)).toBeVisible();
    await expect(storedText()).toBe("<p>reference</p>");
  },
};

/** At a link, the button shows its address and can remove it. */
export const ExistingLink: Story = {
  args: {
    text: '<p>see <a href="/openbis/webapp/eln-lims/?x=1">entry</a></p>',
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("entry"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await expect(
      await screen.findByRole("textbox", { name: "Web address" }),
    ).toHaveValue("/openbis/webapp/eln-lims/?x=1");
    await userEvent.click(screen.getByRole("button", { name: "Remove link" }));
    await expect(storedText()).toBe("<p>see entry</p>");
  },
};
