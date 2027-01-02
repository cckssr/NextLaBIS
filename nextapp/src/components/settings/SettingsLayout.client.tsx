"use client";

import { Anchor, Box, Group } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { findSettingsPage, SETTINGS_HREF } from "@/lib/settings/settingsPages";
import { SettingsNav } from "./SettingsNav.client";

export interface SettingsLayoutProps {
  /** The page that is open. */
  children: ReactNode;
}

/**
 * Frame of every page of the settings. Small screens have no room for the
 * navigation: there a link leads back to the list that the page belongs to, and
 * from a list to the overview.
 */
export function SettingsLayout({ children }: SettingsLayoutProps) {
  const pathname = usePathname();
  if (pathname === SETTINGS_HREF) return children;
  const list = findSettingsPage(pathname);
  const back =
    list && list.href !== pathname
      ? list
      : { href: SETTINGS_HREF, label: "All settings" };
  return (
    <Group align="flex-start" wrap="nowrap" gap="xl">
      {/* Navigation, on wide screens. */}
      <Box w={190} flex="none" visibleFrom="md">
        <SettingsNav />
      </Box>
      <Box flex={1} miw={0}>
        {/* Way back, on small screens. */}
        <Box hiddenFrom="md" mb="xs">
          <Anchor component={Link} href={back.href} size="sm">
            <Group component="span" gap={4} display="inline-flex">
              <IconArrowLeft size={16} aria-hidden />
              {back.label}
            </Group>
          </Anchor>
        </Box>
        {children}
      </Box>
    </Group>
  );
}
