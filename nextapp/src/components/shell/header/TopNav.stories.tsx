import { AppShell } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { commonUsers } from "@/lib/mocks/commonUsers";
import { TopNav } from "./TopNav.client";

const meta = {
  title: "Shell/Header/TopNav",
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
    title: "NextLaBIS",
    currentView: { type: "dashboard" },
    isNavigationOpen: { mobile: false, desktop: false },
    toggleNavigation: { mobile: fn(), desktop: fn() },
  },
} satisfies Meta<typeof TopNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Dashboard is the active view. */
export const Default: Story = {};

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

/** Connected to openBIS: the user has a menu, see [Shell/Header/UserMenu](?path=/docs/shell-header-usermenu--docs). */
export const SignedIn: Story = {
  args: { user: commonUsers.mariaGarcia },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Account of Dr. Garcia" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/Dr. Johnson/)).toBeNull();
  },
};

/** Sidebar open: the burger shows its close state. */
export const NavigationOpen: Story = {
  args: { isNavigationOpen: { mobile: false, desktop: true } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    ).toHaveAttribute("aria-expanded", "true");
  },
};

const LONG_TITLE = "Electronic Lab Notebook of the Physics Department";

/** The title ends with "…"; nothing wraps or leaves the header. */
export const LongTitle: Story = {
  args: { title: LONG_TITLE },
  play: async ({ canvas }) => {
    const { bottom } = canvas.getByText(LONG_TITLE).getBoundingClientRect();
    await expect(bottom).toBeLessThanOrEqual(60);
    await expect(
      canvas.getByRole("link", { name: "Settings" }).getBoundingClientRect()
        .right,
    ).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const LongTitleMobile: Story = {
  ...LongTitle,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/**
 * Below the `md` breakpoint the links collapse to icons. On phones the title
 * replaces the one to the dashboard.
 * All of them fit into the header, or they would cover the page below it.
 */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, args, userEvent }) => {
    const burger = canvas.getByRole("button", { name: "Toggle navigation" });
    await userEvent.click(burger);
    await expect(args.toggleNavigation.mobile).toHaveBeenCalledOnce();
    await expect(args.toggleNavigation.desktop).not.toHaveBeenCalled();
    await expect(canvas.queryByRole("link", { name: "Dashboard" })).toBeNull();
    await expect(
      canvas.getByRole("link", { name: "NextLaBIS, home" }),
    ).toHaveAttribute("href", "/dashboard");
    for (const name of ["Search", "Create", "Settings"]) {
      // The icon-only link: it has no text, so the name is its aria-label.
      const button = canvas.getByRole("link", { name });
      await expect(button).toHaveAttribute("aria-label", name);
      const { right, bottom } = button.getBoundingClientRect();
      await expect(right).toBeLessThanOrEqual(window.innerWidth);
      await expect(bottom).toBeLessThanOrEqual(60);
    }
  },
};

/** The main pages are links, so they also open in a new tab. */
export const Interactions: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    );
    await expect(args.toggleNavigation.desktop).toHaveBeenCalledOnce();

    for (const [name, href] of [
      ["NextLaBIS, home", "/dashboard"],
      ["Dashboard", "/dashboard"],
      ["Search", "/search"],
      ["Create", "/create"],
      ["Settings", "/settings"],
    ]) {
      await expect(canvas.getByRole("link", { name })).toHaveAttribute(
        "href",
        href,
      );
    }
  },
};
