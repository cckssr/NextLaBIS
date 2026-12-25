"use client";

import { AppShell, useMantineTheme } from "@mantine/core";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  readNavigationOpen,
  writeNavigationOpen,
} from "@/lib/navigation/navigationState";
import { SideNav, type SideNavProps } from "./SideNav.client";
import { TopNav } from "./TopNav.client";

/** Top nav view of each route that has its own nav button. */
const VIEW_BY_SEGMENT: Record<string, string> = {
  dashboard: "dashboard",
  inventory: "inventory",
  search: "search",
  create: "create-object",
  settings: "settings",
};

/** View of a pathname; "other" (no active button) for e.g. entity pages. */
function getViewType(pathname: string): string {
  return VIEW_BY_SEGMENT[pathname.split("/")[1]] ?? "other";
}

/**
 * Props for AppShellContent component.
 *
 * @property navigation - Functions that load the side navigation
 * @property {React.ReactNode} children - The main content of the application
 */
export interface AppShellContentProps {
  /** Load the side navigation. Keep them stable between renders. */
  navigation: Pick<SideNavProps, "loadChildren" | "loadPath">;
  children: React.ReactNode;
}

/**
 * Client Component: Manages interactive state for the application shell.
 *
 * This component:
 * - Manages sidebar navigation state
 * - Handles navigation button interactions
 * - Renders header, sidebar, and main content
 * - Breadcrumbs are rendered by the entity pages, which resolve the trail
 *   on the server (see lib/breadcrumbs/getBreadcrumbs.ts)
 *
 * Server/Client:
 * - Client Component (interactive state management)
 *
 * @param {AppShellContentProps} props - Component props
 * @returns {React.ReactElement} Rendered shell content
 */
export default function AppShellContent({
  navigation,
  children,
}: AppShellContentProps) {
  const pathname = usePathname();
  const { breakpoints } = useMantineTheme();
  const [navigationOpen, setNavigationOpen] = useState(false);
  /** Stays true, so that closing the navigation keeps its state. */
  const [navigationLoaded, setNavigationLoaded] = useState(false);

  /** The navigation covers the page on small screens. */
  const coversPage = () =>
    !window.matchMedia(`(min-width: ${breakpoints.sm})`).matches;

  function openNavigation(open: boolean) {
    setNavigationOpen(open);
    if (open) setNavigationLoaded(true);
  }

  // Not while rendering: the server does not know what this browser stored.
  useEffect(() => {
    if (readNavigationOpen() && !coversPage()) openNavigation(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleNavigation() {
    openNavigation(!navigationOpen);
    if (!coversPage()) writeNavigationOpen(!navigationOpen);
  }

  return (
    <AppShell
      padding="md"
      header={{ height: 60 }}
      navbar={{
        width: 300,
        breakpoint: "sm",
        collapsed: { mobile: !navigationOpen, desktop: !navigationOpen },
      }}
    >
      {/* Header: menu button, main navigation, user. */}
      <TopNav
        currentView={{ type: getViewType(pathname) }}
        isNavigationOpen={navigationOpen}
        toggleNavigation={toggleNavigation}
        navigateToInventory={() => {}}
        navigateToSearch={() => {}}
        navigateToCreateObject={() => {}}
        navigateToSettings={() => {}}
      />

      {/* Side navigation, opened by the menu button. */}
      <AppShell.Navbar p="xs">
        {navigationLoaded && (
          <SideNav
            {...navigation}
            onOpenPage={() => {
              if (coversPage()) openNavigation(false);
            }}
          />
        )}
      </AppShell.Navbar>

      {/* The page. */}
      <AppShell.Main maw={1200} ml={navigationOpen ? "md" : "auto"} mr="auto">
        {children}
      </AppShell.Main>
    </AppShell>
  );
}
