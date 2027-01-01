import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { SettingHint } from "./SettingHint.client";

const meta = {
  title: "Settings/SettingHint",
  component: SettingHint,
  args: { label: "Mandatory", children: "Nobody can save without a value." },
} satisfies Meta<typeof SettingHint>;

export default meta;
type Story = StoryObj<typeof meta>;

/** It opens with the keyboard, too. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: "About Mandatory" }),
    ).toHaveFocus();
    const hint = await screen.findByText("Nobody can save without a value.");
    await waitFor(() => expect(hint).toBeVisible());
  },
};
