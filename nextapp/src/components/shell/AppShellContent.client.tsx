"use client";

import {
  AppShell,
  Box,
  Button,
  Group,
  Text,
  useAppShellResize,
} from "@mantine/core";
import { useHotkeys, useMediaQuery, useMounted } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { EntityTabsContext } from "@/components/shared/EntityEdit/entityTabsContext";
import { OperatorLinks } from "@/components/shared/OperatorInfo/OperatorLinks";
import { OperatorNotice } from "@/components/shared/OperatorInfo/OperatorNotice";
import type { BrandLogo } from "@/lib/branding/model";
import type { OperatorLink } from "@/lib/config/model";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import type { EntityTab } from "@/lib/navigation/entityTabs";
import {
  NAVIGATION_WIDTH,
  writeNavigationOpen,
  writeNavigationWidth,
} from "@/lib/navigation/navigationState";
import {
  loadNavigationChildren,
  loadNavigationEntities,
  loadNavigationPath,
} from "@/lib/navigation/navigationRequests";
import type { SearchEntities } from "@/lib/search/model";
import { requestSearch } from "@/lib/search/searchRequests";
import { IsAdministratorContext } from "@/lib/settings/useSettingsGroups";
import { parseEntityHref } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";
import classes from "./AppShellContent.module.css";
import { EntityTabs } from "./tabs/EntityTabs.client";
import { EntityTabsMenu } from "./tabs/EntityTabsMenu.client";
import { SideNav, type SideNavProps } from "./navigation/SideNav.client";
import { TopNav } from "./header/TopNav.client";
import { QuickSearch } from "./search/QuickSearch.client";
import { useEntityTabs } from "./tabs/useEntityTabs";
import { useRecentPages } from "@/components/shared/useRecentPages";

/** Of the main navigation, and of the tabs below it on wide screens. */
const HEADER_HEIGHT = 60;
const TABS_HEIGHT = 36;

/** Where the navigation covers the page, as in the CSS module. */
const PHONE = "(max-width: 47.99em)";

/** Time to reopen a tab with unsaved changes, as for undoing *Discard*. */
const REOPEN_TIME_MS = 10_000;

const RESIZE_OPTIONS = {
  min: NAVIGATION_WIDTH.min,
  max: NAVIGATION_WIDTH.max,
  label: "Resize side navigation",
};

/** Top nav view of each route that has its own nav button. */
const VIEW_BY_SEGMENT: Record<string, string> = {
  dashboard: "dashboard",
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
 * @property title - Name of this installation, shown in the header
 * @property logo - Logo of the operator; by default the icon of the app
 * @property notice - What the operator wants to tell all users
 * @property links - Links of the operator, e.g. to the imprint
 * @property navigation - How the side navigation loads and starts
 * @property onSearch - Finds entities for the quick search
 * @property user - Who is signed in
 * @property isAdministrator - Whether the user administers the server
 * @property version - Version of NextLaBIS
 * @property {React.ReactNode} children - The main content of the application
 */
export interface AppShellContentProps {
  title: string;
  logo?: BrandLogo;
  notice?: string;
  links?: readonly OperatorLink[];
  /**
   * Functions that load the side navigation, by default from the routes of the
   * app; keep them stable. The other values come from cookies.
   */
  navigation: Partial<
    Pick<SideNavProps, "loadChildren" | "loadPath" | "loadEntities">
  > & {
    /** Open at the start on wide screens. */
    defaultOpen?: boolean;
    /** Width at the start on wide screens, in pixels. */
    defaultWidth?: number;
    /** Leaves room for tabs until the browser has said which are open. */
    defaultHasTabs?: boolean;
  };
  /** Finds entities, by default with the route of the app. */
  onSearch?: SearchEntities;
  /** Who is signed in, see `TopNav`. */
  user?: PersonRef;
  /** Adds the settings that only administrators of the server need. */
  isAdministrator?: boolean;
  /** Version of NextLaBIS, see `TopNav`. */
  version?: string;
  children: React.ReactNode;
}

/**
 * Client Component: Manages interactive state for the application shell.
 *
 * This component:
 * - Manages sidebar navigation state
 * - Handles navigation button interactions
 * - Renders header, tabs, sidebar, and main content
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
  title,
  logo,
  notice,
  links = [],
  navigation,
  onSearch = requestSearch,
  user,
  isAdministrator = false,
  version,
  children,
}: AppShellContentProps) {
  const pathname = usePathname();
  const navigationId = useId();
  const mainId = useId();
  const {
    defaultOpen = false,
    defaultWidth,
    defaultHasTabs = false,
    loadChildren = loadNavigationChildren,
    loadPath = loadNavigationPath,
    loadEntities = loadNavigationEntities,
  } = navigation;
  // Also while the navigation is closed: every page counts.
  const recentPages = useRecentPages(pathname);
  const entityTabs = useEntityTabs(pathname, loadEntities);
  const hasTabs =
    entityTabs.tabs.length > 0 || (!entityTabs.isLoaded && defaultHasTabs);
  // On small screens the navigation covers the page, so it starts closed.
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(defaultOpen);
  const isOpen = mobileOpen || desktopOpen;
  const isPhone = useMediaQuery(PHONE);

  const [searchOpen, setSearchOpen] = useState(false);
  // Also in a text field, but not in a rich text: there it adds a link.
  useHotkeys([["mod+K", () => setSearchOpen(true)]], []);

  // A link on the page disappears with it, and so does the focus. Without
  // this, the keyboard would start over at the top of the window.
  const shownPath = useRef(pathname);
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    if (document.activeElement !== document.body) return;
    document.getElementById(mainId)?.focus({ preventScroll: true });
  }, [pathname, mainId]);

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

  /**
   * Closing asks nothing: unsaved changes stay in the browser, and it can be
   * undone. `href` is the page to go back to, if it was open.
   */
  function offerReopening(
    message: string,
    { href, onReopen }: { href: string | null; onReopen: () => void },
    autoClose: number | false = REOPEN_TIME_MS,
  ) {
    const id = `reopen-${message}-${href}`;
    const handleReopen = () => {
      notifications.hide(id);
      onReopen();
    };
    const buttonProps = {
      size: "compact-sm",
      variant: "default",
      flex: "none",
      children: "Reopen",
    };
    notifications.show({
      id,
      color: "warning",
      autoClose,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">{message}</Text>
          {href === null ? (
            <Button {...buttonProps} onClick={handleReopen} />
          ) : (
            <Button
              {...buttonProps}
              component={Link}
              href={href}
              onNavigate={handleReopen}
            />
          )}
        </Group>
      ),
    });
  }

  function handleCloseTab(tab: EntityTab) {
    const index = entityTabs.tabs.indexOf(tab);
    entityTabs.close(tab.href);
    // With the last tab the row disappears, and the focus with it.
    if (entityTabs.tabs.length === 1) document.getElementById(mainId)?.focus();
    if (!tab.hasDraft) return;
    offerReopening(
      "Tab closed. Its unsaved changes are kept in this browser.",
      {
        href: tab.href,
        onReopen: () => entityTabs.restore(tab, index),
      },
    );
  }

  function handleCloseAll() {
    const { tabs, activeHref } = entityTabs;
    const draftCount = tabs.filter((tab) => tab.hasDraft).length;
    entityTabs.closeAll();
    document.getElementById(mainId)?.focus();
    const closed = `${formatCount(tabs.length, "tab")} closed.`;
    offerReopening(
      draftCount === 0
        ? closed
        : `${closed} Unsaved changes in ${draftCount} of them are kept in this browser.`,
      { href: activeHref, onReopen: () => entityTabs.restoreAll(tabs) },
      // Nobody should miss that something was not saved.
      draftCount === 0 ? REOPEN_TIME_MS : false,
    );
  }

  return (
    <IsAdministratorContext value={isAdministrator}>
      <AppShell
        padding="md"
        header={{
          height: {
            base: HEADER_HEIGHT,
            sm: HEADER_HEIGHT + (hasTabs ? TABS_HEIGHT : 0),
          },
        }}
        resize={resize}
        navbar={{
          width: NAVIGATION_WIDTH.default,
          breakpoint: "sm",
          collapsed: { mobile: !mobileOpen, desktop: !desktopOpen },
        }}
      >
        {/* First stop of the Tab key: past the navigation and the open tabs. */}
        <a href={`#${mainId}`} className={classes.skipLink}>
          Skip to content
        </a>

        {/* Header: menu button, main navigation, user. */}
        <TopNav
          title={title}
          logo={logo}
          currentView={{ type: getViewType(pathname) }}
          navigationId={navigationId}
          isNavigationOpen={{ mobile: mobileOpen, desktop: desktopOpen }}
          toggleNavigation={{
            mobile: () => setMobileOpen(!mobileOpen),
            desktop: toggleDesktop,
          }}
          onOpenSearch={() => setSearchOpen(true)}
          user={user}
          version={version}
          compactChildren={
            entityTabs.tabs.length > 0 && (
              <EntityTabsMenu
                withCount
                tabs={entityTabs.tabs}
                nodes={entityTabs.nodes}
                activeHref={entityTabs.activeHref}
                onSelect={entityTabs.announce}
                onPin={entityTabs.pin}
                onClose={handleCloseTab}
                onCloseAll={handleCloseAll}
              />
            )
          }
        >
          {/* The entity pages that are open. */}
          {entityTabs.tabs.length > 0 && (
            <EntityTabs
              tabs={entityTabs.tabs}
              nodes={entityTabs.nodes}
              activeHref={entityTabs.activeHref}
              onSelect={entityTabs.announce}
              onPin={entityTabs.pin}
              onMove={entityTabs.move}
              onClose={handleCloseTab}
              onCloseAll={handleCloseAll}
            />
          )}
        </TopNav>

        {/* Opened by the button in the header. */}
        <QuickSearch
          opened={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSearch={onSearch}
          userId={user?.userId}
          page={parseEntityHref(pathname)}
        />

        {/* Side navigation, opened by the menu button. */}
        <AppShell.Navbar
          p="xs"
          bg="var(--app-navigation-background)"
          id={navigationId}
          aria-label="Side navigation"
          className={classes.navbar}
          mod={{ "mobile-open": mobileOpen, "desktop-open": desktopOpen }}
        >
          {wasOpened && isBrowser && (
            <SideNav
              loadChildren={loadChildren}
              loadPath={loadPath}
              loadEntities={loadEntities}
              recentPages={recentPages}
              isVisible={isOpen}
              onOpenPage={() => setMobileOpen(false)}
            />
          )}
        </AppShell.Navbar>

        {/* The page. */}
        <AppShell.Main
          id={mainId}
          tabIndex={-1}
          className={classes.main}
          // Nobody can see where the focus is behind the navigation.
          inert={mobileOpen && isPhone}
        >
          <div className={classes.page}>
            {/* What the operator wants to tell all users. */}
            {notice && (
              <Box mb="md">
                <OperatorNotice message={notice} />
              </Box>
            )}
            <EntityTabsContext value={entityTabs.context}>
              {children}
            </EntityTabsContext>
            {/* Imprint, privacy, and help. */}
            {links.length > 0 && (
              <Box component="footer" mt="xl">
                <OperatorLinks links={links} />
              </Box>
            )}
          </div>
        </AppShell.Main>
      </AppShell>
    </IsAdministratorContext>
  );
}
