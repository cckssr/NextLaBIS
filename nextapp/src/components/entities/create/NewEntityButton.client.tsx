"use client";

import { Button } from "@mantine/core";
import { IconCopy, IconPlus } from "@tabler/icons-react";
import Link from "next/link";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { CreatableKind } from "@/lib/entities/newEntity";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { newEntityHref } from "@/lib/utils/entityHref";

export interface NewEntityButtonProps {
  kind: CreatableKind;
  /** Space, project, or collection the new entity will be in. */
  placeId?: OpenbisPermId;
  /** Duplicate this object instead of starting empty. */
  sourceId?: OpenbisPermId;
}

/**
 * Opens the page for a new entity, with the place or the object to duplicate
 * already chosen. A link, so it opens in a new tab as well, and unsaved
 * changes on the page can stop it.
 */
export function NewEntityButton({
  kind,
  placeId,
  sourceId,
}: NewEntityButtonProps) {
  const Icon = sourceId ? IconCopy : IconPlus;
  return (
    <Button
      component={Link}
      href={newEntityHref(kind, { placeId, sourceId })}
      variant="default"
      leftSection={<Icon size={16} aria-hidden />}
    >
      {sourceId ? "Duplicate" : `New ${ENTITY_KIND_LABELS[kind].toLowerCase()}`}
    </Button>
  );
}
