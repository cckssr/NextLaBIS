import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { ReplaceTermsDialog } from "./ReplaceTermsDialog.client";

const term = (code: string, label: string) => ({
  code,
  label,
  description: "",
  official: true,
});

const meta = {
  title: "Settings/ReplaceTermsDialog",
  component: ReplaceTermsDialog,
  args: {
    usedTerms: { PETROL_ETHER: 1, HEXANES: 24 },
    terms: [term("HEXANE", "n-Hexane"), term("TOLUENE", "Toluene")],
    onCancel: fn(),
    onAnswer: fn(),
  },
} satisfies Meta<typeof ReplaceTermsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every removed term needs another one. */
export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const save = await screen.findByRole("button", {
      name: "Replace and save",
    });
    for (const code of Object.keys(args.usedTerms)) {
      await expect(save).toBeDisabled();
      await userEvent.click(
        screen.getByRole("combobox", { name: `Instead of ${code}` }),
      );
      await userEvent.click(
        await screen.findByRole("option", { name: "n-Hexane (HEXANE)" }),
      );
    }
    await userEvent.click(save);
    await expect(args.onAnswer).toHaveBeenCalledWith({
      PETROL_ETHER: "HEXANE",
      HEXANES: "HEXANE",
    });
  },
};
