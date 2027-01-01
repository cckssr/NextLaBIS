import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { SettingsFormFooter } from "./SettingsFormFooter.client";

const meta = {
  title: "Settings/SettingsFormFooter",
  component: SettingsFormFooter,
  args: { action: "Save", sending: false, onCancel: fn() },
} satisfies Meta<typeof SettingsFormFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NothingToSave: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
};

export const Sending: Story = {
  args: { sending: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Cancel" })).toBeDisabled();
  },
};

/** For what cannot be undone. */
export const Dangerous: Story = {
  args: { action: "Delete for good", isDangerous: true },
};

/** The code leads to the entry in the log of the server. */
export const Failed: Story = {
  args: {
    failure: {
      text: "The server could not save the change.",
      code: "3f2a9c1e",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("3f2a9c1e");
  },
};
