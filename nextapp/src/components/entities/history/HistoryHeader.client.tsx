"use client";

import { Button, Group, Text, Title } from "@mantine/core";
import { IconChevronLeft } from "@tabler/icons-react";
import Link from "next/link";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { EntityHistory } from "@/lib/history/model";
import { entityHref } from "@/lib/utils/entityHref";

export type HistoryHeaderProps = Pick<
  EntityHistory,
  "kind" | "permId" | "code" | "name"
>;

/** Title of the page of a history, with the way back to the entity. */
export function HistoryHeader({
  kind,
  permId,
  code,
  name,
}: HistoryHeaderProps) {
  return (
    <Group justify="space-between" align="flex-end">
      {/* Whose history it is. */}
      <Group gap="xs" align="baseline" miw={0}>
        <Title order={1} size="h2">
          History
        </Title>
        <Text c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {name === null ? code : `${name} · ${code}`}
        </Text>
      </Group>
      {/* Back to its page. */}
      <Button
        component={Link}
        href={entityHref(kind, permId)}
        variant="default"
        size="xs"
        leftSection={<IconChevronLeft size={14} aria-hidden />}
      >
        {`Back to ${ENTITY_KIND_LABELS[kind].toLowerCase()}`}
      </Button>
    </Group>
  );
}
