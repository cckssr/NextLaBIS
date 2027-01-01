"use client";

import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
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
  IconTrash,
} from "@tabler/icons-react";
import { memo, type ClipboardEvent, type KeyboardEvent } from "react";

import type { SettingErrors } from "@/lib/masterdata/typeSettings";
import type {
  TermSettings,
  VocabularyTermDetails,
} from "@/lib/masterdata/vocabulary";
import { DragHandle } from "./DragHandle.client";
import classes from "./rowDrag.module.css";

/** A term while an administrator edits the list. */
export interface EditedTerm extends VocabularyTermDetails {
  /** Stays the same when the code of a new term changes. */
  id: string;
  /** openBIS does not have it yet. */
  isNew: boolean;
  /** Stays in the list until the change is saved. */
  isRemoved: boolean;
  /** An approved term stays approved. */
  wasOfficial: boolean;
}

/**
 * What the user can do with a row. The list passes the same object each time,
 * so that only the rows that differ render again.
 */
export interface TermRowActions {
  onChange: (id: string, change: Partial<TermSettings>) => void;
  /** Rows of a spreadsheet; `true` if they became terms. */
  onPasteRows: (id: string, text: string) => boolean;
  /** Enter in one of the fields. */
  onEnter: (id: string) => void;
  onStep: (id: string, step: -1 | 1) => void;
  onRemove: (id: string) => void;
  onRestore: (id: string) => void;
}

export interface TermRowProps {
  term: EditedTerm;
  /** Shows the column about approval. */
  hasApproval: boolean;
  errors: SettingErrors<TermSettings>;
  isDragged: boolean;
  /** A dragged term would go here. */
  drop?: "above" | "below";
  actions: TermRowActions;
}

/** One term of a vocabulary, to change, move, or remove. */
export const TermRow = memo(function TermRow({
  term,
  hasApproval,
  errors,
  isDragged,
  drop,
  actions,
}: TermRowProps) {
  const { id, code, label, description, isNew, isRemoved, isInternal } = term;
  const name = code || "the new term";
  const onChange = (change: Partial<TermSettings>) =>
    actions.onChange(id, change);
  const onStep = (step: -1 | 1) => actions.onStep(id, step);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    actions.onEnter(id);
  }

  function handlePaste(event: ClipboardEvent) {
    if (actions.onPasteRows(id, event.clipboardData.getData("text/plain")))
      event.preventDefault();
  }

  return (
    <Table.Tr
      className={classes.row}
      data-field={id}
      data-drop={drop}
      opacity={isDragged ? 0.5 : undefined}
    >
      {/* Terms of openBIS keep their place; the others move around them. */}
      <Table.Td pe={0} w={36}>
        {!isInternal && <DragHandle id={id} name={name} onStep={onStep} />}
      </Table.Td>
      {/* The code is fixed once openBIS has it. */}
      <Table.Td style={{ overflowWrap: "anywhere" }}>
        {isNew ? (
          <TextInput
            size="xs"
            aria-label="Code of the new term"
            aria-required
            autoComplete="off"
            spellCheck={false}
            value={code}
            error={errors.code}
            onChange={(event) =>
              onChange({ code: event.currentTarget.value.toUpperCase() })
            }
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <Group gap="xs">
            <Text
              size="sm"
              td={isRemoved ? "line-through" : undefined}
              c={isRemoved ? "dimmed" : undefined}
            >
              {code}
            </Text>
            {isInternal && (
              <Badge size="sm" variant="default" tt="none">
                Internal
              </Badge>
            )}
          </Group>
        )}
      </Table.Td>
      {isRemoved ? (
        // What happens to it, with the way back.
        <Table.Td colSpan={hasApproval ? 4 : 3}>
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" c="dimmed">
              Removed when you save
            </Text>
            <Button
              size="compact-sm"
              variant="default"
              flex="none"
              aria-label={`Undo removal of ${name}`}
              onClick={() => actions.onRestore(id)}
            >
              Undo
            </Button>
          </Group>
        </Table.Td>
      ) : (
        <>
          {/* What users read in a field. */}
          <Table.Td>
            {isInternal ? (
              <Text size="sm">{label}</Text>
            ) : (
              <TextInput
                size="xs"
                aria-label={`Label of ${name}`}
                placeholder={code}
                autoComplete="off"
                value={label}
                error={errors.label}
                onChange={(event) =>
                  onChange({ label: event.currentTarget.value })
                }
                onKeyDown={handleKeyDown}
              />
            )}
          </Table.Td>
          <Table.Td>
            {isInternal ? (
              <Text size="sm">{description}</Text>
            ) : (
              <TextInput
                size="xs"
                aria-label={`Description of ${name}`}
                autoComplete="off"
                value={description}
                onChange={(event) =>
                  onChange({ description: event.currentTarget.value })
                }
                onKeyDown={handleKeyDown}
              />
            )}
          </Table.Td>
          {/* Terms that users added wait for this. */}
          {hasApproval && (
            <Table.Td>
              <Checkbox
                aria-label={`${name} is official`}
                checked={term.official}
                disabled={isInternal || term.wasOfficial}
                onChange={(event) =>
                  onChange({ official: event.currentTarget.checked })
                }
              />
            </Table.Td>
          )}
          {/* Everything else, also for who cannot drag. */}
          <Table.Td ps={0} w={36}>
            {!isInternal && (
              <Menu position="bottom-end" keepMounted={false}>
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
                    Move up
                  </Menu.Item>
                  <Menu.Item
                    leftSection={<IconArrowDown size={14} aria-hidden />}
                    onClick={() => onStep(1)}
                  >
                    Move down
                  </Menu.Item>
                  <Menu.Item
                    color="danger"
                    leftSection={<IconTrash size={14} aria-hidden />}
                    onClick={() => actions.onRemove(id)}
                  >
                    Remove
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            )}
          </Table.Td>
        </>
      )}
    </Table.Tr>
  );
});
