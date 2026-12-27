"use client";

import { Button, Group } from "@mantine/core";
import Link from "next/link";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { CreatableKind } from "@/lib/entities/newEntity";
import { newEntityHref } from "@/lib/utils/entityHref";
import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";

/** Most used first. */
const KINDS: CreatableKind[] = ["OBJECT", "COLLECTION", "PROJECT"];

export interface NewEntityKindNavProps {
  /** Kind of the page that is open. */
  current: CreatableKind;
}

/**
 * Switches between the pages for new objects, collections, and projects. For
 * users who come from the main navigation: from the page of an entity, the
 * kind is chosen already.
 */
export function NewEntityKindNav({ current }: NewEntityKindNavProps) {
  return (
    <Group component="nav" aria-label="What to create" gap={4}>
      {KINDS.map((kind) => {
        const Icon = ENTITY_KIND_ICONS[kind];
        const isCurrent = kind === current;
        return (
          <Button
            key={kind}
            component={Link}
            href={newEntityHref(kind)}
            // All three fit in one line on a phone.
            px="xs"
            variant={isCurrent ? "light" : "subtle"}
            aria-current={isCurrent ? "page" : undefined}
            leftSection={<Icon size={16} aria-hidden />}
          >
            {ENTITY_KIND_LABELS[kind]}
          </Button>
        );
      })}
    </Group>
  );
}
