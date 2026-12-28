import { Stack, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { deleteDraft, writeDraft } from "@/lib/drafts/draftStore";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { PROPERTY_DRAFT_VERSION } from "@/lib/properties/form/propertyDraft";
import type { RawPropertyValue } from "@/lib/properties/model";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { EntityDescription } from "./EntityDescription.client";

const DRAFT_KEY = "story:entity-description";
const [{ space, projects }, { space: plainSpace }] = mockSpaceContents;
const onSave = fn(async () => ({ ok: true as const }));

const meta = {
  title: "Entities/Page/EntityDescription",
  component: EntityDescription,
  args: {
    description: space.description,
    labelledBy: "story-description",
    draftKey: DRAFT_KEY,
  },
  parameters: { frozen: false },
  // Heading and button come from the page.
  decorators: [
    (Story, { args, parameters }) => (
      <EntityEditProvider onSave={onSave} frozen={parameters.frozen}>
        <Stack gap="xs">
          <Title order={2} size="h3" id={args.labelledBy}>
            Description
          </Title>
          <div>
            <EntityEditButton />
          </div>
          <Story />
        </Stack>
      </EntityEditProvider>
    ),
  ],
  beforeEach: async () => {
    onSave.mockClear();
    await deleteDraft(DRAFT_KEY);
    return () => deleteDraft(DRAFT_KEY);
  },
} satisfies Meta<typeof EntityDescription>;

export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

/** The editor loads on demand. */
const findEditor = (canvas: Canvas) =>
  canvas.findByRole("textbox", { name: "Description" }, { timeout: 5000 });

/** An earlier visit left a change that was never saved. */
const storeDraft = (base: RawPropertyValue) =>
  writeDraft(DRAFT_KEY, {
    version: PROPERTY_DRAFT_VERSION,
    savedAt: Date.parse("2026-03-01T11:58:00Z"),
    properties: {
      DESCRIPTION: {
        dataType: "MULTILINE_VARCHAR",
        base,
        value: "<p>Draft of the description</p>",
      },
    },
  });

/** Formatted text, as the ELN stores it. */
export const Default: Story = {
  args: { description: projects[0].description },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** *Edit* leads straight into the text; only the description is saved. */
export const Edit: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const text = await findEditor(canvas);
    await waitFor(() => expect(text).toHaveFocus());
    await expect(canvas.getByText("No changes")).toBeVisible();
    await userEvent.keyboard("New: ");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText(/^New: Quantum/)).toBeVisible();
    await expect(onSave).toHaveBeenCalledWith({
      description: expect.stringMatching(/^<p>New: Quantum.*<strong>/),
      before: { DESCRIPTION: space.description },
    });
  },
};

/** An emptied description is cleared in openBIS. */
export const Clear: Story = {
  args: { description: "Oxide films" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.click(await findEditor(canvas));
    await userEvent.keyboard("{Control>}a{/Control}{Backspace}");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("No description")).toBeVisible();
    await expect(onSave).toHaveBeenCalledWith({
      description: null,
      before: { DESCRIPTION: "Oxide films" },
    });
  },
};

/** Text without markup, e.g. from an import, stays as it is until a change. */
export const PlainText: Story = {
  args: { description: plainSpace.description },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await findEditor(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(canvas.getByText(plainSpace.description!)).toBeVisible();
  },
};

export const Empty: Story = {
  args: { description: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No description")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible();
  },
};

/** *Undo* brings the discarded text back into the editor. */
export const DiscardAndUndo: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const text = await findEditor(canvas);
    await waitFor(() => expect(text).toHaveFocus());
    await userEvent.keyboard("New: ");
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByText(/^Quantum mechanics/)).toBeVisible();
    // The toolbar has an Undo as well.
    const discarded = within(await screen.findByRole("alert"));
    await userEvent.click(discarded.getByRole("button", { name: "Undo" }));
    await expect(await findEditor(canvas)).toHaveTextContent(/^New: Quantum/);
  },
};

/** The page was closed with an unsaved change. */
export const FoundDraft: Story = {
  beforeEach: () => storeDraft(space.description ?? null),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    await expect(await findEditor(canvas)).toHaveTextContent(/^Draft of/);
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
  },
};

/** Someone else changed the description after the draft was written. */
export const Conflict: Story = {
  beforeEach: () => storeDraft("<p>Older description</p>"),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    await expect(await findEditor(canvas)).toHaveTextContent(/^Draft of/);
    await expect(canvas.getByText(/^Changed in openBIS since/)).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Use this value for Description" }),
    );
    await waitFor(async () =>
      expect(await findEditor(canvas)).toHaveTextContent(/^Quantum/),
    );
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/** openBIS rejects every change of a frozen entity. */
export const Frozen: Story = {
  parameters: { frozen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Frozen in openBIS/)).toBeVisible();
    await expect(canvas.getByText(/^Quantum mechanics/)).toBeVisible();
  },
};
