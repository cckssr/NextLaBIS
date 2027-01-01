"use client";

import { ActionIcon, Button, Group, Text, Title } from "@mantine/core";
import { IconChevronLeft } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";

export interface EntitySubpageHeaderProps {
  /** What the page shows of the entity, e.g. `History`. */
  title: string;
  kind: OpenbisEntityKind;
  permId: string;
  code: string;
  /** `null` if it has none. */
  name: string | null;
  /** Buttons before the way back. */
  actions?: ReactNode;
}

/** Title of a page below that of an entity, with the way back to it. */
export function EntitySubpageHeader({
  title,
  kind,
  permId,
  code,
  name,
  actions,
}: EntitySubpageHeaderProps) {
  const href = entityHref(kind, permId);
  const backLabel = `Back to ${ENTITY_KIND_LABELS[kind].toLowerCase()}`;
  return (
    <Group justify="space-between" align="flex-end">
      {/* What it shows, and of which entity. */}
      <Group gap="xs" align="baseline" miw={0}>
        <Title order={1} size="h2">
          {title}
        </Title>
        <Text c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {name === null ? code : `${name} · ${code}`}
        </Text>
      </Group>
      <Group gap="xs">
        {actions}
        {/* Back to its page; on a phone, only an icon. */}
        <Button
          component={Link}
          href={href}
          visibleFrom="sm"
          variant="default"
          leftSection={<IconChevronLeft size={16} aria-hidden />}
        >
          {backLabel}
        </Button>
        <ActionIcon
          component={Link}
          href={href}
          hiddenFrom="sm"
          variant="default"
          size="input-sm"
          aria-label={backLabel}
        >
          <IconChevronLeft size={16} aria-hidden />
        </ActionIcon>
      </Group>
    </Group>
  );
}
