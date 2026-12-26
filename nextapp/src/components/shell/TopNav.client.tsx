"use client";

import {
  AppShell,
  Group,
  Button,
  ActionIcon,
  Avatar,
  Text,
  Burger,
  Flex,
} from "@mantine/core";
import {
  IconDashboard,
  IconSearch,
  IconSquareRoundedPlus,
  IconSettings,
  IconNotebook,
  Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { PersonRef } from "@/lib/model/OpenBISModel";
import { UserMenu } from "./UserMenu.client";

export interface TopNavProps {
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
  /** Who is signed in. Mock data has no login and shows a made-up name. */
  user?: PersonRef;
  /** Second row of the header, e.g. `EntityTabs`. */
  children?: ReactNode;
}

const VIEWS = [
  {
    href: "/dashboard",
    icon: IconDashboard,
    label: "Dashboard",
    viewType: "dashboard",
  },
  { href: "/search", icon: IconSearch, label: "Search", viewType: "search" },
  {
    href: "/create",
    icon: IconSquareRoundedPlus,
    label: "Create",
    viewType: "create-object",
  },
  {
    href: "/settings",
    icon: IconSettings,
    label: "Settings",
    viewType: "settings",
  },
];

/**
 * Top navigation bar shown on all application pages.
 *
 * Responsibilities:
 * - Links to the main pages
 * - Toggle sidebar navigation
 * - Display user identity
 *
 * Server/Client:
 * - Client Component (interactive)
 */
export function TopNav({
  currentView,
  navigationId,
  isNavigationOpen,
  toggleNavigation,
  user,
  children,
}: TopNavProps) {
  const burgerProps = {
    size: "md",
    "aria-label": "Toggle navigation",
    "aria-controls": navigationId,
  };
  return (
    <AppShell.Header display="flex" style={{ flexDirection: "column" }}>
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
          mx="xs"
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

        {/* Logo and title */}
        <Group gap="xs" wrap="nowrap" visibleFrom="sm">
          <IconNotebook size={25} stroke={1.5} />
          <Text fw={600} size="h1" style={{ whiteSpace: "nowrap" }}>
            OpenBIS ELN-LIMS
          </Text>
        </Group>

        {/* Main pages */}
        <Group ml={{ base: 0, sm: "xl" }} gap={8} wrap="nowrap">
          {VIEWS.map((view) => (
            <NavigationButton
              key={view.viewType}
              {...view}
              isActive={currentView.type === view.viewType}
            />
          ))}
        </Group>

        {/* User info */}
        <Group ml="auto" mr={{ base: 0, sm: "md" }} wrap="nowrap">
          {user ? (
            <UserMenu user={user} />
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
      {/* Second row */}
      {children}
    </AppShell.Header>
  );
}

interface NavigationButtonProps {
  href: string;
  icon: Icon;
  label: string;
  isActive: boolean;
}

/**
 * Link to a main page: icon and label on wide screens, only the icon on small
 * ones. A link, so unsaved changes can stop it.
 */
function NavigationButton({
  href,
  icon: IconComponent,
  label,
  isActive,
}: NavigationButtonProps) {
  const linkProps = {
    component: Link,
    href,
    variant: isActive ? "light" : "subtle",
    "aria-current": isActive ? ("page" as const) : undefined,
  };

  return (
    <>
      {/* Wide screens: icon and label. */}
      <Button
        {...linkProps}
        size="sm"
        leftSection={<IconComponent stroke={1.5} />}
        visibleFrom="md"
      >
        <Text>{label}</Text>
      </Button>
      {/* Small screens: icon only. */}
      <ActionIcon
        {...linkProps}
        aria-label={label}
        title={label}
        size="lg"
        hiddenFrom="md"
      >
        <IconComponent stroke={1.5} />
      </ActionIcon>
    </>
  );
}
