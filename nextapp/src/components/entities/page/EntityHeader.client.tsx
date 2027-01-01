"use client";

import {
  Anchor,
  Badge,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { getFreezeState } from "@/lib/entities/freezeState";
import { typeHref } from "@/lib/masterdata/typeHref";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { searchTagHref } from "@/lib/search/searchQuery";
import { CopyTextButton } from "@/components/shared/CopyTextButton/CopyTextButton.client";
import { TagPill } from "@/components/shared/TagPill/TagPill";
import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";

export interface EntityHeaderProps {
  entity: OpenbisEntity;
  /** Name from the properties (`getEntityName`); without one, the code is the title. */
  name?: string | null;
  /** *Edit* and the menu of the entity, at the end of the title. */
  actions?: ReactNode;
}

/** A state of the entity; its tooltip opens on hover, focus and touch. */
function StateBadge({
  label,
  description,
  icon,
}: {
  label: string;
  description: string;
  icon?: ReactNode;
}) {
  return (
    <Tooltip
      label={description}
      multiline
      maw={280}
      withArrow
      events={{ hover: true, focus: true, touch: true }}
    >
      <Badge variant="default" leftSection={icon} tabIndex={0} tt="none">
        {label}
      </Badge>
    </Tooltip>
  );
}

const DATASET_KIND_STATES = {
  PHYSICAL: null,
  CONTAINER: {
    label: "Container",
    description: "Groups other datasets and has no files of its own.",
  },
  LINK: {
    label: "Link",
    description: "Its files are stored outside openBIS.",
  },
};

/**
 * Title area of an entity page: kind, name, state, code, type and tags. The
 * code is always visible, because it identifies the entity in openBIS. Where
 * the entity is, the breadcrumbs above show.
 */
export function EntityHeader({ entity, name, actions }: EntityHeaderProps) {
  const Icon = ENTITY_KIND_ICONS[entity.kind];
  const freeze = getFreezeState(entity);
  const datasetState =
    entity.kind === "DATASET" ? DATASET_KIND_STATES[entity.datasetKind] : null;
  const type =
    "type" in entity
      ? {
          code: entity.type.code,
          href: typeHref(entity.kind, entity.type.code),
        }
      : undefined;
  const tags = "tags" in entity ? (entity.tags ?? []) : [];

  const copyCode = <CopyTextButton value={entity.code} label="Copy code" />;

  return (
    <Stack component="header" gap={4}>
      {/* First line: icon of the kind, name, badges for the state, actions. */}
      <Group gap="xs">
        <Group gap="xs" wrap="nowrap" align="flex-start" miw={0}>
          <Tooltip label={ENTITY_KIND_LABELS[entity.kind]} withArrow>
            <Icon
              size={24}
              stroke={1.5}
              role="img"
              aria-label={ENTITY_KIND_LABELS[entity.kind]}
              style={{ flexShrink: 0, marginTop: 4 }}
            />
          </Tooltip>
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            {name ?? entity.code}
          </Title>
        </Group>
        {/* Without a name the title is the code. */}
        {!name && copyCode}
        {/* Badges: frozen, shared, kind of dataset. */}
        {freeze && (
          <StateBadge {...freeze} icon={<IconLock size={12} aria-hidden />} />
        )}
        {entity.kind === "OBJECT" && entity.space === null && (
          <StateBadge
            label="Shared"
            description="Belongs to no space and is visible to all users."
          />
        )}
        {datasetState && <StateBadge {...datasetState} />}
        {/* Edit, and the menu with the other actions. */}
        {actions && (
          <Group gap="xs" wrap="nowrap" ml="auto">
            {actions}
          </Group>
        )}
      </Group>
      {/* Second line: code, type, and tags. */}
      {(name || type || tags.length > 0) && (
        <Group gap="xs" c="dimmed" fz="sm">
          {name && (
            <Group gap={4} wrap="nowrap" miw={0}>
              <Text
                size="sm"
                ff="monospace"
                style={{ overflowWrap: "anywhere" }}
              >
                {entity.code}
              </Text>
              {copyCode}
            </Group>
          )}
          {name && type && <span aria-hidden>·</span>}
          {/* The type leads to its description and fields. */}
          {type && (
            <Anchor
              component={Link}
              href={type.href}
              size="sm"
              c="inherit"
              style={{ overflowWrap: "anywhere" }}
            >
              {type.code}
            </Anchor>
          )}
          {/* Each leads to what else has it. openBIS sends only the tags of the
              user. */}
          {tags.length > 0 && (
            <Tooltip label="Your tags, only you see them" withArrow>
              <Group gap="xs" role="group" aria-label="Your tags">
                {tags.map((tag) => (
                  <TagPill
                    key={tag}
                    label={tag}
                    href={searchTagHref(entity.kind, tag)}
                  />
                ))}
              </Group>
            </Tooltip>
          )}
        </Group>
      )}
    </Stack>
  );
}
