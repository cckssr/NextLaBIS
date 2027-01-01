import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { SettingsFailure } from "./SettingsFailure.client";

const meta = {
  title: "Settings/SettingsFailure",
  component: SettingsFailure,
  args: { failure: { text: "You do not have the right to make this change." } },
} satisfies Meta<typeof SettingsFailure>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The log of the server has more about it. */
export const WithCode: Story = {
  args: { failure: { text: "No answer from openBIS.", code: "4f1c20ab" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/4f1c20ab/)).toBeVisible();
  },
};

export const NoFailure: Story = {
  args: { failure: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
};
