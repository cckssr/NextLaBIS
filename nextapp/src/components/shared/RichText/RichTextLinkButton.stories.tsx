import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { expect, screen, waitFor } from "storybook/test";

import { elnObjectAddress } from "@/lib/richText/objectLink";
import { RichTextLinkButton } from "./RichTextLinkButton.client";
import { clickIntoText, storedText, useStoryEditor } from "./useStoryEditor";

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

/** Changes the text of a link; its address and formatting stay. */
export const EditText: Story = {
  args: {
    text: '<p>see <strong><a href="https://example.org/dsc">entry</a></strong> here</p>',
  },
  play: async ({ canvas, userEvent }) => {
    await clickIntoText(userEvent, await canvas.findByText("entry"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    const text = await screen.findByRole("textbox", { name: "Text" });
    await expect(text).toHaveValue("entry");
    await userEvent.clear(text);
    await userEvent.type(text, "reference curve{Enter}");
    await expect(storedText()).toMatch(
      /^<p>see .*https:\/\/example\.org\/dsc.*reference curve.* here<\/p>$/,
    );
    await expect(storedText()).toContain("<strong>");
  },
};

/** Changes the address; the text stays. */
export const EditAddress: Story = {
  args: { text: '<p><a href="https://example.org/dsc">entry</a></p>' },
  play: async ({ canvas, userEvent }) => {
    await clickIntoText(userEvent, await canvas.findByText("entry"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    const address = await screen.findByRole("textbox", { name: "Web address" });
    await userEvent.clear(address);
    await userEvent.type(address, "example.org/tga{Enter}");
    await expect(storedText()).toBe(
      '<p><a href="https://example.org/tga">entry</a></p>',
    );
  },
};

/** Without a selection, text and address are inserted. */
export const NewLink: Story = {
  args: { text: "" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("textbox", { name: "Notes" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Text" }),
      "Reference",
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Web address" }),
      "www.example.org{Enter}",
    );
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Notes" })).toHaveFocus(),
    );
    await userEvent.keyboard(" and more");
    await expect(storedText()).toBe(
      '<p><a href="https://www.example.org">Reference</a> and more</p>',
    );
  },
};

/** The address of an object page of this app is stored as that of the ELN. */
export const ObjectPageAddress: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.dblClick(await canvas.findByText("reference"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Web address" }),
      `${location.origin}/object/20240115093015001-5001{Enter}`,
    );
    await expect(storedText()).toBe(
      `<p><a href="${elnObjectAddress("20240115093015001-5001").replaceAll("&", "&amp;")}">reference</a></p>`,
    );
  },
};
