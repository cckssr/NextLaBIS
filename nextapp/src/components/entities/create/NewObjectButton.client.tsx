"use client";

import { Button } from "@mantine/core";
import { IconCopy, IconPlus } from "@tabler/icons-react";
import Link from "next/link";

import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { newObjectHref } from "@/lib/utils/entityHref";

export interface NewObjectButtonProps {
  /** Project or collection the new object will be in. */
  placeId?: OpenbisPermId;
  /** Duplicate this object instead of starting empty. */
  sourceId?: OpenbisPermId;
}

/**
 * Opens the page for a new object, with the place or the object to duplicate
 * already chosen. A link, so it opens in a new tab as well, and unsaved
 * changes on the page can stop it.
 */
export function NewObjectButton({ placeId, sourceId }: NewObjectButtonProps) {
  const Icon = sourceId ? IconCopy : IconPlus;
  return (
    <Button
      component={Link}
      href={newObjectHref({ placeId, sourceId })}
      variant="default"
      leftSection={<Icon size={16} aria-hidden />}
    >
      {sourceId ? "Duplicate" : "New object"}
    </Button>
  );
}
