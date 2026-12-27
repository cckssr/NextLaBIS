"use client";

import {
  ActionIcon,
  Badge,
  Group,
  Paper,
  Tooltip,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import { IconArrowBackUp, IconLock, IconX } from "@tabler/icons-react";

import type { RelatedObject } from "@/lib/objects/model";
import { ObjectSummary } from "@/components/properties/reference/ObjectSummary";

export interface RelatedObjectItemProps {
  object: RelatedObject;
  /** What will happen to the link on saving. */
  change?: "added" | "removed";
  /**
   * Removes the link, or keeps it if it was removed. Without it there is no
   * button.
   */
  onToggle?: () => void;
}

/**
 * One parent or child in edit mode. A removed one stays, crossed out, until it
 * is saved, so it can be brought back. A link that is frozen has a lock
 * instead of the button.
 */
export function RelatedObjectItem({
  object,
  change,
  onToggle,
}: RelatedObjectItemProps) {
  const { code, permId, locked } = object;
  const isRemoved = change === "removed";
  const action = isRemoved ? `Keep ${code}` : `Remove ${code}`;
  const lockText = `Cannot be removed: ${code} is frozen in openBIS.`;

  return (
    <Paper component="li" withBorder px="sm" py="xs" data-related={permId}>
      <Group justify="space-between" wrap="nowrap" gap="sm">
        {/* The object; crossed out if its link will be removed. */}
        <Group miw={0} td={isRemoved ? "line-through" : undefined}>
          <ObjectSummary object={object} link withType />
        </Group>
        <Group gap="xs" wrap="nowrap" flex="none">
          {/* What saving will do. */}
          {change && (
            <Badge
              variant="light"
              color={isRemoved ? "danger" : "success"}
              tt="none"
            >
              {isRemoved ? "Removed" : "Added"}
            </Badge>
          )}
          {/* Removes the link or keeps it; or why neither is possible. */}
          {!onToggle ? null : locked && !change ? (
            <Tooltip
              label={lockText}
              multiline
              maw={280}
              withArrow
              events={{ hover: true, focus: true, touch: true }}
            >
              <UnstyledButton c="dimmed" p={6} lh={0}>
                <IconLock size={16} aria-hidden />
                <VisuallyHidden>{lockText}</VisuallyHidden>
              </UnstyledButton>
            </Tooltip>
          ) : (
            <Tooltip label={isRemoved ? "Keep" : "Remove"} withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={action}
                onClick={onToggle}
              >
                {isRemoved ? (
                  <IconArrowBackUp size={16} aria-hidden />
                ) : (
                  <IconX size={16} aria-hidden />
                )}
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Group>
    </Paper>
  );
}
