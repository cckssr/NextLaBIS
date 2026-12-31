import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@mantine/core";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { expect, screen, waitFor } from "storybook/test";

import { elnObjectAddress } from "@/lib/richText/objectLink";
import {
  RichTextObjectButton,
  type RichTextObjectForm,
} from "./RichTextObjectButton.client";
import { clickIntoText, storedText, useStoryEditor } from "./useStoryEditor";

const OBJECT = {
  permId: "20240115093015001-5001",
  code: "QD_B1_001",
  name: "CdSe core-shell QD",
};
const LINK = `<a href="${elnObjectAddress(OBJECT.permId).replaceAll("&", "&amp;")}">`;

/** Stands for the form with the search (Properties/Building blocks/ObjectLinkForm). */
const NamedObject: RichTextObjectForm = ({ onInsert }) => (
  <Button size="xs" onClick={() => onInsert(OBJECT)}>
    Insert QD_B1_001
  </Button>
);
const UnnamedObject: RichTextObjectForm = ({ onInsert }) => (
  <Button size="xs" onClick={() => onInsert({ ...OBJECT, name: undefined })}>
    Insert QD_B1_001
  </Button>
);

function ObjectButtonWithText({
  text,
  form,
}: {
  text: string;
  form: RichTextObjectForm;
}) {
  const editor = useStoryEditor(text, "Notes");
  return (
    editor && (
      <MantineEditor editor={editor} variant="subtle">
        <RichTextObjectButton editor={editor} form={form} />
        <MantineEditor.Content />
      </MantineEditor>
    )
  );
}

const meta = {
  title: "Shared/RichText/RichTextObjectButton",
  component: ObjectButtonWithText,
  args: { text: "<p>Heated the sample</p>", form: NamedObject },
} satisfies Meta<typeof ObjectButtonWithText>;

export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

async function insertObject({
  canvas,
  userEvent,
}: Pick<PlayContext, "canvas" | "userEvent">) {
  await userEvent.click(canvas.getByRole("button", { name: "Link to object" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "Insert QD_B1_001" }),
  );
}

/** Inserts the name at the cursor; text typed next is not linked. */
export const Default: Story = {
  args: { text: "" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("textbox", { name: "Notes" }),
    );
    await insertObject({ canvas, userEvent });
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Notes" })).toHaveFocus(),
    );
    await userEvent.keyboard(" was heated");
    await expect(storedText()).toBe(
      `<p>${LINK}CdSe core-shell QD</a> was heated</p>`,
    );
  },
};

/** The code stands for an object without a name. */
export const WithoutName: Story = {
  args: { text: "", form: UnnamedObject },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole("textbox", { name: "Notes" });
    await insertObject({ canvas, userEvent });
    await expect(storedText()).toBe(`<p>${LINK}QD_B1_001</a></p>`);
  },
};

/** Selected text stays and becomes the link. */
export const SelectedText: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.dblClick(await canvas.findByText("Heated the sample"));
    await userEvent.keyboard("{Control>}a{/Control}");
    await insertObject({ canvas, userEvent });
    await expect(storedText()).toBe(`<p>${LINK}Heated the sample</a></p>`);
  },
};

/** At a link, its address changes and its text stays. */
export const ExistingLink: Story = {
  args: { text: '<p>see <a href="https://example.org/dsc">entry</a></p>' },
  play: async ({ canvas, userEvent }) => {
    await clickIntoText(userEvent, await canvas.findByText("entry"));
    await insertObject({ canvas, userEvent });
    await expect(storedText()).toBe(`<p>see ${LINK}entry</a></p>`);
  },
};
