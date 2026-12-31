"use client";

import { ActionIcon, Group, Menu, Tooltip } from "@mantine/core";
import {
  IconArrowDown,
  IconArrowUp,
  IconBraces,
  IconCopy,
  IconDots,
  IconEye,
  IconEyeOff,
  IconX,
} from "@tabler/icons-react";

import { EMPTY_GROUP, type QueryNode } from "@/lib/search/advanced/queryTree";

export interface NodeActionsProps {
  /** The condition or group that the buttons belong to. */
  node: QueryNode;
  isFirst: boolean;
  isLast: boolean;
  /** Another group around it is possible. */
  canGroup: boolean;
  canDuplicate: boolean;
  /** Replaces it, `null` removes it. */
  onChange: (node: QueryNode | null) => void;
  /** Up (-1) or down (1) in its group. */
  onMove: (step: 1 | -1) => void;
  onDuplicate: () => void;
}

/** What can be done with a condition or a group of an advanced search. */
export function NodeActions({
  node,
  isFirst,
  isLast,
  canGroup,
  canDuplicate,
  onChange,
  onMove,
  onDuplicate,
}: NodeActionsProps) {
  const name = node.type === "group" ? "group" : "condition";
  const button = { variant: "subtle", color: "gray", size: 30 } as const;
  // The icon shows the state, the label what a click does.
  const OffIcon = node.isOff ? IconEyeOff : IconEye;
  const offLabel = `Switch ${name} ${node.isOff ? "on" : "off"}`;
  return (
    <Group gap={0} wrap="nowrap">
      {/* Everything that is needed less often. */}
      <Menu position="bottom-end">
        <Menu.Target>
          <Tooltip label="Duplicate or move" withArrow>
            <ActionIcon {...button} aria-label={`More for this ${name}`}>
              <IconDots size={16} aria-hidden />
            </ActionIcon>
          </Tooltip>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={<IconCopy size={14} aria-hidden />}
            disabled={!canDuplicate}
            onClick={onDuplicate}
          >
            Duplicate
          </Menu.Item>
          {canGroup && (
            <Menu.Item
              leftSection={<IconBraces size={14} aria-hidden />}
              onClick={() =>
                onChange({ ...EMPTY_GROUP, combine: "any", items: [node] })
              }
            >
              Put into a group
            </Menu.Item>
          )}
          <Menu.Item
            leftSection={<IconArrowUp size={14} aria-hidden />}
            disabled={isFirst}
            onClick={() => onMove(-1)}
          >
            Move up
          </Menu.Item>
          <Menu.Item
            leftSection={<IconArrowDown size={14} aria-hidden />}
            disabled={isLast}
            onClick={() => onMove(1)}
          >
            Move down
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      {/* Keeps it in the form, but out of the search. */}
      <Tooltip label={offLabel} withArrow>
        <ActionIcon
          {...button}
          aria-label={offLabel}
          onClick={() => onChange({ ...node, isOff: !node.isOff })}
        >
          <OffIcon size={16} aria-hidden />
        </ActionIcon>
      </Tooltip>
      <Tooltip label={`Remove ${name}`} withArrow>
        <ActionIcon
          {...button}
          aria-label={`Remove ${name}`}
          onClick={() => onChange(null)}
        >
          <IconX size={16} aria-hidden />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}
