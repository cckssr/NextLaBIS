"use client";

import { NavLink, Stack, Text } from "@mantine/core";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";

import {
  isSettingsPageOpen,
  type SettingsGroup,
} from "@/lib/settings/settingsPages";
import { useSettingsGroups } from "@/lib/settings/useSettingsGroups";

/** Pages of one group below its name. */
function NavGroup({ label, pages }: SettingsGroup) {
  const pathname = usePathname();
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId}>
      <Text id={labelId} size="xs" c="dimmed" fw={600} px="sm" mb={4}>
        {label}
      </Text>
      {pages.map((page) => (
        <NavLink
          key={page.href}
          component={Link}
          href={page.href}
          label={page.label}
          active={isSettingsPageOpen(page.href, pathname)}
          aria-current={
            page.href === pathname
              ? "page"
              : isSettingsPageOpen(page.href, pathname) || undefined
          }
          py={6}
          style={{ borderRadius: "var(--mantine-radius-default)" }}
        />
      ))}
    </div>
  );
}

/** Links to all pages of the settings, beside each of them. */
export function SettingsNav() {
  const groups = useSettingsGroups();
  return (
    <Stack component="nav" aria-label="Settings" gap="md">
      {groups.map((group) => (
        <NavGroup key={group.label} {...group} />
      ))}
    </Stack>
  );
}
