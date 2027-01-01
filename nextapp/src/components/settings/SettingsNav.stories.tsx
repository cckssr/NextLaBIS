import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { SettingsNav } from "./SettingsNav.client";

const meta = {
  title: "Settings/SettingsNav",
  component: SettingsNav,
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: "/settings/object-types" },
    },
  },
} satisfies Meta<typeof SettingsNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Object types" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      canvas.getByRole("link", { name: "Property types" }),
    ).not.toHaveAttribute("aria-current");
  },
};

/** The list stays marked while one of its types is open. */
export const BelowAPage: Story = {
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: "/settings/object-types/XRD" },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Object types" }),
    ).toHaveAttribute("aria-current", "true");
  },
};
