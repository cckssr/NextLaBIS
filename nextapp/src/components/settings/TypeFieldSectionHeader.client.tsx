"use client";

import {
  ActionIcon,
  Box,
  Group,
  Menu,
  Table,
  Text,
  TextInput,
} from "@mantine/core";
import {
  IconArrowDown,
  IconArrowUp,
  IconDotsVertical,
  IconX,
} from "@tabler/icons-react";
import type { ReactNode } from "react";

import classes from "./rowDrag.module.css";
import {
  isSectionLocked,
  UNTITLED,
  type EditedSection,
} from "@/lib/masterdata/fieldEditor";

export interface TypeFieldSectionHeaderProps {
  section: EditedSection;
  /** What to call it. */
  name: string;
  error: string | null;
  /** A dragged property would become the first of the section. */
  isDropPlace?: boolean;
  /** Columns of the table. */
  columnCount: number;
  /** Nothing about the section can change. @default false */
  isReadOnly?: boolean;
  onRename: (title: string) => void;
  onStep: (step: -1 | 1) => void;
  /** Removes the heading, not the properties. */
  onDissolve: () => void;
  /** Button that adds a property. */
  children?: ReactNode;
}

/** Name of a section above its properties, to change, move, or dissolve it. */
export function TypeFieldSectionHeader({
  section,
  name,
  error,
  isDropPlace = false,
  columnCount,
  isReadOnly = false,
  onRename,
  onStep,
  onDissolve,
  children,
}: TypeFieldSectionHeaderProps) {
  const isUntitled = section.id === UNTITLED;
  const isLocked = isReadOnly || isSectionLocked(section);
  return (
    <Table.Tr
      className={classes.row}
      data-drop={isDropPlace ? "below" : undefined}
    >
      <Table.Th scope="rowgroup" colSpan={columnCount} pt="md" fw={400}>
        <Group
          justify="space-between"
          wrap="nowrap"
          align="flex-start"
          className={classes.visiblePart}
        >
          {/* The name; openBIS keeps that of a section with its own properties. */}
          {isUntitled || isLocked ? (
            <Text
              size="sm"
              c={isUntitled ? "dimmed" : undefined}
              fw={isUntitled ? undefined : 600}
            >
              {isUntitled ? "Without a section" : section.title}
            </Text>
          ) : (
            <Box flex="0 1 320px">
              <TextInput
                size="xs"
                fw={600}
                aria-label="Name of the section"
                data-section-name={section.id}
                value={section.title}
                error={error}
                onChange={(event) => onRename(event.currentTarget.value)}
              />
            </Box>
          )}
          <Group gap="xs" wrap="nowrap" flex="none">
            {children}
            {/* Actions for the whole section. */}
            {!isUntitled && !isReadOnly && (
              <Menu position="bottom-end">
                <Menu.Target>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    aria-label={`Actions for ${name}`}
                  >
                    <IconDotsVertical size={16} aria-hidden />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item
                    leftSection={<IconArrowUp size={14} aria-hidden />}
                    onClick={() => onStep(-1)}
                  >
                    Move section up
                  </Menu.Item>
                  <Menu.Item
                    leftSection={<IconArrowDown size={14} aria-hidden />}
                    onClick={() => onStep(1)}
                  >
                    Move section down
                  </Menu.Item>
                  {!isLocked && (
                    <Menu.Item
                      leftSection={<IconX size={14} aria-hidden />}
                      onClick={onDissolve}
                    >
                      Remove only the heading
                    </Menu.Item>
                  )}
                </Menu.Dropdown>
              </Menu>
            )}
          </Group>
        </Group>
      </Table.Th>
    </Table.Tr>
  );
}
