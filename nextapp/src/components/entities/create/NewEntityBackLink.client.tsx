"use client";

import { Anchor, Group } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";

export interface NewEntityBackLinkProps {
  /** Page the user came from: the place, or the object to duplicate. */
  entity: {
    kind: OpenbisEntityKind;
    permId: string;
    code: string;
    name: string | null;
  };
}

/** Way out of creating an entity. */
export function NewEntityBackLink({ entity }: NewEntityBackLinkProps) {
  return (
    <Anchor
      component={Link}
      href={entityHref(entity.kind, entity.permId)}
      size="sm"
      style={{ alignSelf: "flex-start", overflowWrap: "anywhere" }}
    >
      <Group gap={4} wrap="nowrap">
        <IconArrowLeft size={14} aria-hidden style={{ flexShrink: 0 }} />
        Back to {entity.name ?? entity.code}
      </Group>
    </Anchor>
  );
}
