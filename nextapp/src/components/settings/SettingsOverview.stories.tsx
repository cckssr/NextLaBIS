import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { SettingsOverview } from "./SettingsOverview.client";

const meta = {
  title: "Settings/SettingsOverview",
  component: SettingsOverview,
} satisfies Meta<typeof SettingsOverview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: /^Property types/ }),
    ).toHaveAttribute("href", "/settings/property-types");
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
