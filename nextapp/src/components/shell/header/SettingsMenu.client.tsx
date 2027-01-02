"use client";

import { ActionIcon, Button, Menu, Text } from "@mantine/core";
import { IconSettings } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

import {
  isSettingsPageOpen,
  SETTINGS_HREF,
} from "@/lib/settings/settingsPages";
import { useSettingsGroups } from "@/lib/settings/useSettingsGroups";

/** The overview, and every page by group. */
function SettingsEntries() {
  const groups = useSettingsGroups();
  const pathname = usePathname();
  return (
    <Menu.Dropdown>
      <Menu.Item
        component={Link}
        href={SETTINGS_HREF}
        aria-current={pathname === SETTINGS_HREF ? "page" : undefined}
      >
        All settings
      </Menu.Item>
      {/* The pages, by group. */}
      {groups.map(({ label, pages }) => (
        <Fragment key={label}>
          <Menu.Divider />
          <Menu.Label>{label}</Menu.Label>
          {pages.map((page) => (
            <Menu.Item
              key={page.href}
              component={Link}
              href={page.href}
              aria-current={
                isSettingsPageOpen(page.href, pathname) || undefined
              }
            >
              {page.label}
            </Menu.Item>
          ))}
        </Fragment>
      ))}
    </Menu.Dropdown>
  );
}

export interface SettingsMenuProps {
  /** A page of the settings is open. */
  isActive: boolean;
}

/**
 * Part of [Shell/Header/TopNav](?path=/docs/shell-header-topnav--docs): a menu
 * that leads straight to each page of the settings. Its first entry is the
 * overview.
 */
export function SettingsMenu({ isActive }: SettingsMenuProps) {
  const buttonProps = {
    variant: isActive ? "light" : "subtle",
    "aria-current": isActive ? ("page" as const) : undefined,
  };
  return (
    <>
      {/* Wide screens: icon and label. */}
      <Menu position="bottom-start">
        <Menu.Target>
          <Button
            {...buttonProps}
            size="sm"
            leftSection={<IconSettings stroke={1.5} />}
            visibleFrom="md"
          >
            <Text>Settings</Text>
          </Button>
        </Menu.Target>
        <SettingsEntries />
      </Menu>
      {/* Small screens: icon only. */}
      <Menu position="bottom">
        <Menu.Target>
          <ActionIcon
            {...buttonProps}
            size="lg"
            aria-label="Settings"
            title="Settings"
            hiddenFrom="md"
          >
            <IconSettings stroke={1.5} />
          </ActionIcon>
        </Menu.Target>
        <SettingsEntries />
      </Menu>
    </>
  );
}
