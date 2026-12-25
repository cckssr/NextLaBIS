import { AppShell } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { TopNav } from "./TopNav.client";

const meta = {
  title: "Shell/TopNav",
  component: TopNav,
  parameters: {
    layout: "fullscreen",
  },
  // TopNav renders AppShell.Header, which needs an AppShell parent.
  decorators: [
    (Story) => (
      <AppShell header={{ height: 60 }}>
        <Story />
      </AppShell>
    ),
  ],
  args: {
    currentView: { type: "dashboard" },
    isNavigationOpen: false,
    toggleNavigation: fn(),
    navigateToInventory: fn(),
    navigateToSearch: fn(),
    navigateToCreateObject: fn(),
    navigateToSettings: fn(),
  },
} satisfies Meta<typeof TopNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Dashboard is the active view. */
export const Default: Story = {};

export const InventoryActive: Story = {
  args: { currentView: { type: "inventory" } },
};

export const SearchActive: Story = {
  args: { currentView: { type: "search" } },
};

export const CreateActive: Story = {
  args: { currentView: { type: "create-object" } },
};

export const SettingsActive: Story = {
  args: { currentView: { type: "settings" } },
};

/** A view without its own nav button (e.g. an entity page): none is active. */
export const NoActiveView: Story = {
  args: { currentView: { type: "space" } },
};

/** Sidebar open: the burger shows its close state. */
export const NavigationOpen: Story = {
  args: { isNavigationOpen: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    ).toHaveAttribute("aria-expanded", "true");
  },
};

/**
 * Below the `md` breakpoint the nav buttons collapse to icon-only buttons.
 * All of them fit into the header, or they would cover the page below it.
 */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    ).toHaveAttribute("aria-expanded", "false");
    for (const name of [
      "Dashboard",
      "Inventory",
      "Search",
      "Create",
      "Settings",
    ]) {
      // The icon-only button: it has no text, so the name is its aria-label.
      const role = name === "Dashboard" ? "link" : "button";
      const button = canvas.getByRole(role, { name });
      await expect(button).toHaveAttribute("aria-label", name);
      const { right, bottom } = button.getBoundingClientRect();
      await expect(right).toBeLessThanOrEqual(window.innerWidth);
      await expect(bottom).toBeLessThanOrEqual(60);
    }
  },
};

/**
 * Burger and nav buttons call their handlers; the dashboard is a link, so it
 * also opens in a new tab.
 */
export const Interactions: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    );
    await expect(args.toggleNavigation).toHaveBeenCalledOnce();

    await expect(
      canvas.getByRole("link", { name: "Dashboard" }),
    ).toHaveAttribute("href", "/dashboard");

    await userEvent.click(canvas.getByRole("button", { name: "Inventory" }));
    await expect(args.navigateToInventory).toHaveBeenCalledOnce();

    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    await expect(args.navigateToSettings).toHaveBeenCalledOnce();
  },
};
