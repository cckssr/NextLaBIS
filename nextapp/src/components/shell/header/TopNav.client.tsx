"use client";

import {
  AppShell,
  Box,
  Group,
  Button,
  ActionIcon,
  Avatar,
  Text,
  Burger,
  Flex,
  UnstyledButton,
} from "@mantine/core";
import {
  IconAdjustmentsHorizontal,
  IconDashboard,
  IconSearch,
  IconSquareRoundedPlus,
  Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { AppLogo } from "@/components/shared/AppLogo/AppLogo";
import type { BrandLogo } from "@/lib/branding/model";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import { advancedSearchHref } from "@/lib/search/advanced/convertQuery";
import { SettingsMenu } from "./SettingsMenu.client";
import classes from "./TopNav.module.css";
import { UserMenu } from "./UserMenu.client";

export interface TopNavProps {
  /** Name of this installation; links to the dashboard. */
  title: string;
  /** Logo of the operator. @default the icon of the app */
  logo?: BrandLogo;
  /** Page with its own button; any other value marks none. */
  currentView: { type: string };
  /** `id` of the side navigation. */
  navigationId?: string;
  /**
   * On small screens the side navigation covers the page, so it is opened
   * there independently of wide screens.
   */
  isNavigationOpen: { mobile: boolean; desktop: boolean };
  toggleNavigation: { mobile: () => void; desktop: () => void };
  /** Opens the search; also done by its shortcut, which the button names. */
  onOpenSearch: () => void;
  /** Who is signed in. Mock data has no login and shows a made-up name. */
  user?: PersonRef;
  /** Version of NextLaBIS, shown in the menu of the user. */
  version?: string;
  /** Second row of the header on wide screens, e.g. `EntityTabs`. */
  children?: ReactNode;
  /** Takes the place of the second row on small screens: a button. */
  compactChildren?: ReactNode;
}

const VIEWS: {
  href?: string;
  icon: Icon;
  label: string;
  viewType?: string;
}[] = [
  {
    href: "/dashboard",
    icon: IconDashboard,
    label: "Dashboard",
    viewType: "dashboard",
  },
  { icon: IconSearch, label: "Search", viewType: "search" },
  {
    href: "/create",
    icon: IconSquareRoundedPlus,
    label: "Create",
    viewType: "create-object",
  },
];

/**
 * Top navigation bar shown on all application pages.
 *
 * Responsibilities:
 * - Links to the main pages; the title leads to the dashboard
 * - Button that opens the search, and beside it the link to the advanced one
 * - Menu with the pages of the settings
 * - Toggle sidebar navigation
 * - Display user identity
 *
 * One row on small screens, two at most on wide ones. A title that is too long
 * ends with "…"; nothing else gets smaller.
 *
 * Server/Client:
 * - Client Component (interactive)
 */
export function TopNav({
  title,
  logo,
  currentView,
  navigationId,
  isNavigationOpen,
  toggleNavigation,
  onOpenSearch,
  user,
  version,
  children,
  compactChildren,
}: TopNavProps) {
  const burgerProps = {
    size: "md",
    "aria-label": "Toggle navigation",
    "aria-controls": navigationId,
  };
  return (
    <AppShell.Header
      display="flex"
      bg="var(--app-header-background)"
      style={{ flexDirection: "column" }}
    >
      <Flex
        justify="flex-start"
        align="center"
        px="xs"
        flex={1}
        mih={0}
        wrap="nowrap"
      >
        {/* Opens and closes the side navigation, one button per screen size. */}
        <Burger
          {...burgerProps}
          opened={isNavigationOpen.mobile}
          onClick={toggleNavigation.mobile}
          mr="xs"
          aria-expanded={isNavigationOpen.mobile}
          hiddenFrom="sm"
        />
        <Burger
          {...burgerProps}
          opened={isNavigationOpen.desktop}
          onClick={toggleNavigation.desktop}
          mx="md"
          aria-expanded={isNavigationOpen.desktop}
          visibleFrom="sm"
        />

        {/* Logo and title, link to the dashboard. */}
        <UnstyledButton
          component={Link}
          href="/dashboard"
          className={classes.home}
          title={title}
          aria-label={`${title}, home`}
          aria-current={currentView.type === "dashboard" ? "page" : undefined}
        >
          <AppLogo logo={logo} size={25} className={classes.logo} />
          <span className={classes.titleSpace}>
            <Text span fw={600} truncate className={classes.title}>
              {title}
            </Text>
          </span>
        </UnstyledButton>

        {/* Main pages, and the search. */}
        <Group
          ml={{ base: "auto", sm: "xl" }}
          className={classes.views}
          wrap="nowrap"
          flex="none"
        >
          {VIEWS.map((view) => (
            <NavigationButton
              key={view.label}
              {...view}
              isActive={currentView.type === view.viewType}
              onOpenSearch={onOpenSearch}
            />
          ))}
          <SettingsMenu isActive={currentView.type === "settings"} />
        </Group>

        {/* User info */}
        <Group
          ml={{ base: 0, sm: "auto" }}
          mr={{ base: 0, sm: "md" }}
          pl={{ base: 0, sm: "xs" }}
          className={classes.user}
          wrap="nowrap"
          flex="none"
        >
          {compactChildren && <Box hiddenFrom="sm">{compactChildren}</Box>}
          {user ? (
            <UserMenu user={user} version={version} />
          ) : (
            <>
              <Text size="sm" c="dimmed" visibleFrom="lg">
                Dr. Johnson • Physics Lab
              </Text>
              <Avatar name="DJ" size="md" />
            </>
          )}
        </Group>
      </Flex>
      {/* Second row, only on wide screens. */}
      {children && <Box visibleFrom="sm">{children}</Box>}
    </AppShell.Header>
  );
}

interface NavigationButtonProps {
  /** Without it, a button: the search opens above the page. */
  href?: string;
  icon: Icon;
  label: string;
  isActive: boolean;
  onOpenSearch: () => void;
}

/**
 * Link to a main page: icon and label on wide screens, only the icon on small
 * ones. A link, so unsaved changes can stop it. On phones the title replaces
 * the one to the dashboard. The search looks the same, but is a button, with
 * the link to the advanced search as its second half.
 */
function NavigationButton({
  href,
  icon: IconComponent,
  label,
  isActive,
  onOpenSearch,
}: NavigationButtonProps) {
  const variant = isActive ? "light" : "subtle";
  const wide = {
    size: "sm",
    leftSection: <IconComponent stroke={1.5} />,
    visibleFrom: "md",
    children: <Text>{label}</Text>,
  };
  const small = {
    "aria-label": label,
    title: label,
    size: "lg",
    hiddenFrom: "md",
    children: <IconComponent stroke={1.5} />,
  };

  if (href === undefined) {
    const buttonProps = {
      variant,
      onClick: onOpenSearch,
      title: `${label} (Ctrl+K or ⌘K)`,
      "aria-haspopup": "dialog" as const,
      "aria-keyshortcuts": "Control+K Meta+K",
    };
    return (
      <Group wrap="nowrap" className={classes.search}>
        <Button {...wide} {...buttonProps} pe="xs" />
        <ActionIcon {...small} {...buttonProps} />
        {/* Straight to the form. Phones have no room; the window leads there. */}
        <ActionIcon
          component={Link}
          href={advancedSearchHref()}
          variant={variant}
          size="input-sm"
          visibleFrom="sm"
          className={classes.advanced}
          aria-label="Advanced search"
          title="Advanced search"
          aria-current={isActive ? "page" : undefined}
        >
          <IconAdjustmentsHorizontal size={18} stroke={1.5} />
        </ActionIcon>
      </Group>
    );
  }

  const linkProps = {
    component: Link,
    href,
    variant,
    "aria-current": isActive ? ("page" as const) : undefined,
  };
  return (
    <>
      {/* Wide screens: icon and label. */}
      <Button {...wide} {...linkProps} />
      {/* Small screens: icon only. */}
      <ActionIcon
        {...small}
        {...linkProps}
        visibleFrom={href === "/dashboard" ? "sm" : undefined}
      />
    </>
  );
}
