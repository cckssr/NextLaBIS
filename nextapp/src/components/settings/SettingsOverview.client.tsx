"use client";

import { NavLink, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import Link from "next/link";

import { useSettingsGroups } from "@/lib/settings/useSettingsGroups";

/** Every page of the settings with what it is for. */
export function SettingsOverview() {
  const groups = useSettingsGroups();
  return (
    <Stack gap="lg">
      <Title order={1} size="h2">
        Settings
      </Title>
      {groups.map(({ label, pages }) => (
        <Stack key={label} component="section" gap="xs">
          <Title order={2} size="h4">
            {label}
          </Title>
          <SimpleGrid minColWidth={280} spacing="xs">
            {pages.map((page) => (
              <NavLink
                key={page.href}
                component={Link}
                href={page.href}
                label={<Text fw={500}>{page.label}</Text>}
                description={page.description}
                h="100%"
                bd="1px solid var(--mantine-color-default-border)"
                bdrs="md"
              />
            ))}
          </SimpleGrid>
        </Stack>
      ))}
    </Stack>
  );
}
