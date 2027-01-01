import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import type { VocabularySettings } from "@/lib/masterdata/vocabulary";
import { VocabularyDialog } from "./VocabularyDialog.client";

/** Frame of [Settings/VocabularyForm](?path=/docs/settings-vocabularyform--docs). */
const meta = {
  title: "Settings/VocabularyDialog",
  component: VocabularyDialog,
  args: {
    opened: true,
    onClose: fn(),
    onSubmit: fn(async ({ code }: VocabularySettings) => ({
      ok: true as const,
      code,
    })),
    onDone: fn(),
  },
} satisfies Meta<typeof VocabularyDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const New: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );
    await expect(args.onClose).toHaveBeenCalled();
  },
};

export const Existing: Story = {
  args: { stored: { code: "SOLVENTS", description: "", urlTemplate: "" } },
  play: async () => {
    await expect(
      await screen.findByRole("dialog", { name: "Settings of SOLVENTS" }),
    ).toBeInTheDocument();
  },
};
