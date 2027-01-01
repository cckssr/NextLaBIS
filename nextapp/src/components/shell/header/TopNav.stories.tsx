import { AppShell } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { commonUsers } from "@/lib/mocks/commonUsers";
import { mockBrandLogo } from "@/lib/mocks/mockBrandLogo";
import { TopNav } from "./TopNav.client";

const meta = {
  title: "Shell/Header/TopNav",
  component: TopNav,
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true },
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
    onOpenSearch: fn(),
  },
} satisfies Meta<typeof TopNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Dashboard is the active view. */
export const Default: Story = {};

export const CreateActive: Story = {
  args: { currentView: { type: "create-object" } },
};

/** Both halves of the search are marked on the search page. */
export const SearchActive: Story = {
  args: { currentView: { type: "search" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Advanced search" }),
    ).toHaveAttribute("aria-current", "page");
  },
};

/** Between phones and wide screens there are only icons. */
export const Tablet: Story = {
  globals: { viewport: { value: "tablet", isRotated: false } },
};

export const SettingsActive: Story = {
  args: { currentView: { type: "settings" } },
};

/** A view without its own nav button (e.g. an entity page): none is active. */
export const NoActiveView: Story = {
  args: { currentView: { type: "space" } },
};

/** Logo from the branding folder of the operator. */
export const Branded: Story = {
  args: { title: "Physics Lab", logo: mockBrandLogo },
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
      canvas.getByRole("button", { name: "Settings" }).getBoundingClientRect()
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
    // The window of the search leads there.
    await expect(
      canvas.queryByRole("link", { name: "Advanced search" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("link", { name: "NextLaBIS, home" }),
    ).toHaveAttribute("href", "/dashboard");
    for (const [role, name] of [
      ["button", "Search"],
      ["link", "Create"],
      ["button", "Settings"],
    ]) {
      // Only an icon: it has no text, so the name is its aria-label.
      const button = canvas.getByRole(role, { name });
      await expect(button).toHaveAttribute("aria-label", name);
      const { right, bottom } = button.getBoundingClientRect();
      await expect(right).toBeLessThanOrEqual(window.innerWidth);
      await expect(bottom).toBeLessThanOrEqual(60);
    }
  },
};

/**
 * The main pages are links, so they also open in a new tab. The search opens
 * [above the page](?path=/docs/shell-search-quicksearch--docs).
 */
export const Interactions: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    );
    await expect(args.toggleNavigation.desktop).toHaveBeenCalledOnce();

    for (const [name, href] of [
      ["NextLaBIS, home", "/dashboard"],
      ["Dashboard", "/dashboard"],
      ["Advanced search", "/search?kind=object&where="],
      ["Create", "/create"],
    ]) {
      await expect(canvas.getByRole("link", { name })).toHaveAttribute(
        "href",
        href,
      );
    }

    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await expect(args.onOpenSearch).toHaveBeenCalledOnce();
  },
};
