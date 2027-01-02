import { Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { SettingsLayout } from "./SettingsLayout.client";

const at = (pathname: string) => ({
  nextjs: { appDirectory: true, navigation: { pathname } },
});

const meta = {
  title: "Settings/SettingsLayout",
  component: SettingsLayout,
  parameters: at("/settings/property-types"),
  args: { children: <Title order={1}>Property types</Title> },
} satisfies Meta<typeof SettingsLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("navigation", { name: "Settings" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("link", { name: "All settings" }),
    ).toBeNull();
  },
};

/** Phones have only the way back. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("navigation")).toBeNull();
    await expect(
      canvas.getByRole("link", { name: "All settings" }),
    ).toHaveAttribute("href", "/settings");
  },
};

/** The list keeps its filter only with the Back button of the browser. */
export const MobileDetails: Story = {
  ...Mobile,
  parameters: at("/settings/property-types/NAME"),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Property types" }),
    ).toHaveAttribute("href", "/settings/property-types");
  },
};

/** The overview lists the pages itself. */
export const Overview: Story = {
  parameters: at("/settings"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("navigation")).toBeNull();
  },
};
