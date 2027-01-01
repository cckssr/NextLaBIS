"use client";

import { Anchor, Box, Group } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { SETTINGS_HREF } from "@/lib/settings/settingsPages";
import { SettingsNav } from "./SettingsNav.client";

export interface SettingsLayoutProps {
  /** The page that is open. */
  children: ReactNode;
}

/**
 * Frame of every page of the settings. Small screens have no room for the
 * navigation: there a link leads back to the overview, which lists the same
 * pages.
 */
export function SettingsLayout({ children }: SettingsLayoutProps) {
  const isOverview = usePathname() === SETTINGS_HREF;
  if (isOverview) return children;
  return (
    <Group align="flex-start" wrap="nowrap" gap="xl">
      {/* Navigation, on wide screens. */}
      <Box w={190} flex="none" visibleFrom="md">
        <SettingsNav />
      </Box>
      <Box flex={1} miw={0}>
        {/* Way back, on small screens. */}
        <Box hiddenFrom="md" mb="xs">
          <Anchor component={Link} href={SETTINGS_HREF} size="sm">
            <Group component="span" gap={4} display="inline-flex">
              <IconArrowLeft size={16} aria-hidden />
              All settings
            </Group>
          </Anchor>
        </Box>
        {children}
      </Box>
    </Group>
  );
}
