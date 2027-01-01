import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { getVocabularyMock } from "@/lib/masterdata/mockProvider";
import { VocabularyActions } from "./VocabularyActions.client";

const vocabulary = getVocabularyMock("QUANTUM_DOT_SAMPLE_STORAGE_SOLVENT")!;
const { code } = vocabulary;
const done = async () => ({ ok: true as const, code });

const meta = {
  title: "Settings/VocabularyActions",
  component: VocabularyActions,
  parameters: { nextjs: { appDirectory: true } },
  args: { vocabulary, onChange: fn(done), onDelete: fn(done) },
} satisfies Meta<typeof VocabularyActions>;

export default meta;
type Story = StoryObj<typeof meta>;

const openMenu = `Actions for ${code}`;

export const EditSettings: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: openMenu }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Edit settings" }),
    );
    const description = await screen.findByLabelText("Description");
    await userEvent.clear(description);
    await userEvent.type(description, "Liquids");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect(args.onChange).toHaveBeenCalledWith({
      code,
      description: "Liquids",
      urlTemplate: "",
    });
  },
};

export const InUse: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: openMenu }));
    const reason = await screen.findByText(
      "Not possible: used in 1 property type",
    );
    await waitFor(() => expect(reason).toBeVisible());
  },
};

/** openBIS refuses both, but an administrator can add terms. */
export const Internal: Story = {
  args: { vocabulary: { ...vocabulary, isInternal: true } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: openMenu }));
    const reason = await screen.findByText(
      "Not possible: it belongs to openBIS",
    );
    await waitFor(() => expect(reason).toBeVisible());
    await expect(
      screen.queryByRole("menuitem", { name: "Edit settings" }),
    ).toBeNull();
  },
};

export const Delete: Story = {
  args: { vocabulary: { ...vocabulary, usedIn: [] } },
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: openMenu }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Delete" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete for good" }),
    );
    await expect(args.onDelete).toHaveBeenCalledWith(code);
  },
};
