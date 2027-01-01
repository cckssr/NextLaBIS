"use client";

import { Button } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import Link from "next/link";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type {
  CreatableKind,
  EntityPlace,
  TypedEntityKind,
} from "@/lib/entities/newEntity";
import { newEntityHref, toPlaceId } from "@/lib/utils/entityHref";

export interface NewEntityButtonProps {
  kind: CreatableKind | TypedEntityKind;
  /** Space, project, collection, or object the new entity will be in. */
  place?: Pick<EntityPlace, "kind" | "permId">;
}

/**
 * Opens the page for a new entity, with the place already chosen. A link, so it opens in a new tab as well, and unsaved
 * changes on the page can stop it.
 */
export function NewEntityButton({ kind, place }: NewEntityButtonProps) {
  return (
    <Button
      component={Link}
      href={newEntityHref(kind, { placeId: place && toPlaceId(place) })}
      variant="default"
      leftSection={<IconPlus size={16} aria-hidden />}
    >
      New {ENTITY_KIND_LABELS[kind].toLowerCase()}
    </Button>
  );
}
