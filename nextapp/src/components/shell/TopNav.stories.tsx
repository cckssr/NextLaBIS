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
    navigateToDashboard: fn(),
    navigateToInventory: fn(),
    navigateToSearch: fn(),
    navigateToCreateObject: fn(),
    navigateToSettings: fn(),
  },
} satisfies Meta<typeof TopNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Dashboard is the active view (as currently wired in the app shell). */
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
};

/** Below the `md` breakpoint the nav buttons collapse to icon-only buttons. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** Burger and nav buttons call their handlers. */
export const Interactions: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    const burger = canvasElement.querySelector<HTMLButtonElement>(
      ".mantine-Burger-root",
    );
    await expect(burger).not.toBeNull();
    await userEvent.click(burger!);
    await expect(args.toggleNavigation).toHaveBeenCalledOnce();

    await userEvent.click(canvas.getByRole("button", { name: "Inventory" }));
    await expect(args.navigateToInventory).toHaveBeenCalledOnce();

    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    await expect(args.navigateToSettings).toHaveBeenCalledOnce();
  },
};
