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
  IconPackage,
  IconSearch,
  IconSquareRoundedPlus,
  IconSettings,
  IconNotebook,
  Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Props for TopNav component.
 *
 * @param currentView - The current view of the application.
 * @param isNavigationOpen - Whether the navigation sidebar is open.
 * @param toggleNavigation - Function to toggle the navigation sidebar.
 * @param navigateToInventory - Function to navigate to the inventory view.
 * @param navigateToSearch - Function to navigate to the search view.
 * @param navigateToCreateObject - Function to navigate to the create object view.
 * @param navigateToSettings - Function to navigate to the settings view.
 */
interface TopNavProps {
  currentView: { type: string };
  isNavigationOpen: boolean;
  toggleNavigation: () => void;
  navigateToInventory: () => void;
  navigateToSearch: () => void;
  navigateToCreateObject: () => void;
  navigateToSettings: () => void;
}

/**
 * Top navigation bar shown on all application pages.
 *
 * Responsibilities:
 * - Global navigation actions
 * - Toggle sidebar navigation
 * - Display user identity
 *
 * Server/Client:
 * - Client Component (interactive)
 */
export function TopNav({
  currentView,
  isNavigationOpen,
  toggleNavigation,
  navigateToInventory,
  navigateToSearch,
  navigateToCreateObject,
  navigateToSettings,
}: TopNavProps) {
  return (
    <AppShell.Header p="xs">
      <Flex justify="flex-start" align="center" h="100%" wrap="nowrap">
        {/* Opens and closes the side navigation. */}
        <Burger
          opened={isNavigationOpen}
          onClick={toggleNavigation}
          size="md"
          mx={{ base: "xs", sm: "md" }}
          aria-label="Toggle navigation"
          aria-expanded={isNavigationOpen}
        />

        {/* Logo and title */}
        <Group gap="xs" wrap="nowrap" visibleFrom="sm">
          <IconNotebook size={25} stroke={1.5} />
          <Text fw={600} size="h1" style={{ whiteSpace: "nowrap" }}>
            OpenBIS ELN-LIMS
          </Text>
        </Group>

        {/* Navigation buttons */}
        <Group ml={{ base: 0, sm: "xl" }} gap={8} wrap="nowrap">
          <NavigationButton
            href="/dashboard"
            currentView={currentView}
            icon={IconDashboard}
            label="Dashboard"
            viewType="dashboard"
          />
          <NavigationButton
            onClick={navigateToInventory}
            currentView={currentView}
            icon={IconPackage}
            label="Inventory"
            viewType="inventory"
          />
          <NavigationButton
            onClick={navigateToSearch}
            currentView={currentView}
            icon={IconSearch}
            label="Search"
            viewType="search"
          />
          <NavigationButton
            onClick={navigateToCreateObject}
            currentView={currentView}
            icon={IconSquareRoundedPlus}
            label="Create"
            viewType="create-object"
          />
          <NavigationButton
            onClick={navigateToSettings}
            currentView={currentView}
            icon={IconSettings}
            label="Settings"
            viewType="settings"
          />
        </Group>

        {/* User info */}
        <Group ml="auto" mr={{ base: 0, sm: "md" }} wrap="nowrap">
          <Text size="sm" c="dimmed" visibleFrom="lg">
            Dr. Johnson • Physics Lab
          </Text>
          <Avatar name="DJ" size="md" />
        </Group>
      </Flex>
    </AppShell.Header>
  );
}

interface NavigationButtonProps {
  /** Pages that exist are links, so unsaved changes can stop them. */
  href?: string;
  onClick?: () => void;
  currentView: { type: string };
  icon: Icon;
  label: string;
  viewType: string;
}

/**
 * Navigation button used inside TopNav.
 *
 * Renders:
 * - Button (icon + label) on desktop
 * - ActionIcon (icon-only) on mobile
 *
 * Active state is derived from currentView.
 */
function NavigationButton({
  href,
  onClick,
  currentView,
  icon: IconComponent,
  label,
  viewType,
}: NavigationButtonProps) {
  const isActive = currentView.type === viewType;
  const renderLink =
    href === undefined
      ? undefined
      : (props: Omit<ComponentProps<typeof Link>, "href">) => (
          <Link {...props} href={href} />
        );

  return (
    <Group>
      {/* Desktop: Icon + Button*/}
      <Button
        variant={isActive ? "light" : "subtle"}
        aria-current={isActive ? "page" : undefined}
        size="sm"
        onClick={onClick}
        renderRoot={renderLink}
        leftSection={<IconComponent stroke={1.5} />}
        visibleFrom="md"
      >
        <Text>{label}</Text>
      </Button>
      {/* Mobile: Icon only */}
      <ActionIcon
        variant={isActive ? "light" : "subtle"}
        aria-current={isActive ? "page" : undefined}
        aria-label={label}
        size="lg"
        onClick={onClick}
        renderRoot={renderLink}
        hiddenFrom="md"
      >
        <IconComponent stroke={1.5} />
      </ActionIcon>
    </Group>
  );
}
