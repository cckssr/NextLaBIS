"use client";

import { AppShell, useAppShellResize } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";

import {
  NAVIGATION_WIDTH,
  writeNavigationOpen,
  writeNavigationWidth,
} from "@/lib/navigation/navigationState";
import classes from "./AppShellContent.module.css";
import { SideNav, type SideNavProps } from "./SideNav.client";
import { TopNav } from "./TopNav.client";
import { useRecentPages } from "./useRecentPages";

const RESIZE_OPTIONS = {
  min: NAVIGATION_WIDTH.min,
  max: NAVIGATION_WIDTH.max,
  label: "Resize side navigation",
};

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
 * @property navigation - How the side navigation loads and starts
 * @property {React.ReactNode} children - The main content of the application
 */
export interface AppShellContentProps {
  /** Functions that load the side navigation; keep them stable. */
  navigation: Pick<
    SideNavProps,
    "loadChildren" | "loadPath" | "loadEntities"
  > & {
    /** Open at the start on wide screens. */
    defaultOpen?: boolean;
    /** Width at the start on wide screens, in pixels. */
    defaultWidth?: number;
  };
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
  const navigationId = useId();
  const { defaultOpen = false, defaultWidth, ...loaders } = navigation;
  // Also while the navigation is closed: every page counts.
  const recentPages = useRecentPages(pathname);
  // On small screens the navigation covers the page, so it starts closed.
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(defaultOpen);
  const isOpen = mobileOpen || desktopOpen;

  // Rendered from the first opening on, so that closing keeps its state. Not
  // on the server, which does not know what this browser remembers.
  const [wasOpened, setWasOpened] = useState(defaultOpen);
  if (isOpen && !wasOpened) setWasOpened(true);
  const isBrowser = useMounted();

  const [initialSizes] = useState({ navbar: defaultWidth });
  const resize = useAppShellResize({
    navbar: RESIZE_OPTIONS,
    initialSizes,
    // Without a size after a double click, which resets it.
    onResizeEnd: ({ navbar = NAVIGATION_WIDTH.default }) =>
      writeNavigationWidth(navbar),
  });

  function toggleDesktop() {
    setDesktopOpen(!desktopOpen);
    writeNavigationOpen(!desktopOpen);
  }

  return (
    <AppShell
      padding="md"
      header={{ height: 60 }}
      resize={resize}
      navbar={{
        width: NAVIGATION_WIDTH.default,
        breakpoint: "sm",
        collapsed: { mobile: !mobileOpen, desktop: !desktopOpen },
      }}
    >
      {/* Header: menu button, main navigation, user. */}
      <TopNav
        currentView={{ type: getViewType(pathname) }}
        navigationId={navigationId}
        isNavigationOpen={{ mobile: mobileOpen, desktop: desktopOpen }}
        toggleNavigation={{
          mobile: () => setMobileOpen(!mobileOpen),
          desktop: toggleDesktop,
        }}
      />

      {/* Side navigation, opened by the menu button. */}
      <AppShell.Navbar
        p="xs"
        id={navigationId}
        aria-label="Side navigation"
        className={classes.navbar}
        mod={{ "mobile-open": mobileOpen, "desktop-open": desktopOpen }}
      >
        {wasOpened && isBrowser && (
          <SideNav
            {...loaders}
            recentPages={recentPages}
            isVisible={isOpen}
            onOpenPage={() => setMobileOpen(false)}
          />
        )}
      </AppShell.Navbar>

      {/* The page. */}
      <AppShell.Main>
        <div className={classes.page}>{children}</div>
      </AppShell.Main>
    </AppShell>
  );
}
