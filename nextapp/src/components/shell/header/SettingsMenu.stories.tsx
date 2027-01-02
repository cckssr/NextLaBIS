import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { IsAdministratorContext } from "@/lib/settings/useSettingsGroups";
import { SettingsMenu } from "./SettingsMenu.client";

const meta = {
  title: "Shell/Header/SettingsMenu",
  component: SettingsMenu,
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: "/settings/property-types/NAME" },
    },
  },
  args: { isActive: false },
} satisfies Meta<typeof SettingsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The entries are links, so unsaved changes can stop them. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    const all = await screen.findByRole("menuitem", { name: "All settings" });
    await waitFor(() => expect(all).toBeVisible());
    await expect(all).toHaveAttribute("href", "/settings");
    await expect(
      screen.getByRole("menuitem", { name: "Property types" }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      screen.queryByRole("menuitem", { name: "Inventory" }),
    ).toBeNull();
  },
};

/** Pages that others have no use for. */
export const Administrator: Story = {
  decorators: [
    (Story) => (
      <IsAdministratorContext value>
        <Story />
      </IsAdministratorContext>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    await expect(
      await screen.findByRole("menuitem", { name: "Inventory" }),
    ).toHaveAttribute("href", "/settings/inventory");
  },
};

export const Active: Story = { args: { isActive: true } };

export const Mobile: Story = {
  ...Default,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
