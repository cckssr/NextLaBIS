"use client";

import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Group,
  Menu,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowDown,
  IconArrowUp,
  IconDotsVertical,
  IconFolderSymlink,
  IconLock,
  IconTrash,
} from "@tabler/icons-react";

import { describeDataType } from "@/lib/masterdata/describeAssignment";
import type { EditedField } from "@/lib/masterdata/fieldEditor";
import {
  canHavePattern,
  getPatternHelp,
  getPatternTypes,
} from "@/lib/masterdata/patternHelp";
import type {
  PropertyAssignment,
  PropertyPatternType,
} from "@/lib/properties/model";
import { DragHandle } from "./DragHandle.client";
import { PatternHint } from "./PatternHint.client";
import classes from "./rowDrag.module.css";

export interface TypeFieldRowProps {
  field: EditedField;
  /** openBIS does not have it in the type yet. */
  isNew: boolean;
  /** Whether the server can check values (openBIS 7). */
  canLimitValues: boolean;
  /** Whether openBIS lets it become mandatory. @default true */
  canBeMandatory?: boolean;
  /** It can only be removed. @default false */
  isReadOnly?: boolean;
  /** What openBIS refused about it. */
  error?: string;
  /** What may be wrong with its settings. */
  warning?: string;
  /** What is wrong with the pattern. */
  patternError?: string;
  /** The user has left the input of the pattern. */
  onPatternLeave: () => void;
  isDragged: boolean;
  /** A dragged property would go here. */
  drop?: "above" | "below";
  /** Sections it can move to; the other ones of the type. */
  targets: readonly { id: string; name: string }[];
  onChange: (change: Partial<PropertyAssignment>) => void;
  onStep: (step: -1 | 1) => void;
  onMoveTo: (sectionId: string) => void;
  onRemove: () => void;
  onRestore: () => void;
}

/** One property of a type with its settings, to move, change, or remove. */
export function TypeFieldRow({
  field: { assignment, isRemoved },
  isNew,
  canLimitValues,
  canBeMandatory = true,
  isReadOnly = false,
  error,
  warning,
  patternError,
  onPatternLeave,
  isDragged,
  drop,
  targets,
  onChange,
  onStep,
  onMoveTo,
  onRemove,
  onRestore,
}: TypeFieldRowProps) {
  const { propertyType, managedInternally: isInternal = false } = assignment;
  const isLocked = isInternal || isReadOnly;
  const { code, label } = propertyType;
  const isComputed = assignment.plugin?.type === "DYNAMIC_PROPERTY";
  const patternType = assignment.patternType ?? "NONE";
  const patternTypes = getPatternTypes(propertyType.dataType, patternType);
  const patternLabel = `${patternTypes.find(({ value }) => value === patternType)?.label} of ${label}`;

  return (
    <Table.Tr
      className={classes.row}
      data-field={code}
      data-drop={drop}
      data-invalid={
        error !== undefined || patternError !== undefined || undefined
      }
      opacity={isDragged ? 0.5 : undefined}
    >
      {/* Handle to drag the row, also with the arrow keys. */}
      <Table.Td pe={0} w={36}>
        {!isReadOnly && <DragHandle id={code} name={label} onStep={onStep} />}
      </Table.Td>
      {/* What the property is, and what is wrong with it. */}
      <Table.Td style={{ overflowWrap: "anywhere" }}>
        <Group gap="xs">
          <Text
            size="sm"
            fw={500}
            td={isRemoved ? "line-through" : undefined}
            c={isRemoved ? "dimmed" : undefined}
          >
            {label}
          </Text>
          {isNew && (
            <Badge size="sm" variant="default" tt="none">
              New
            </Badge>
          )}
          {isInternal && (
            <Tooltip
              label="Belongs to openBIS: only its place within the section can change."
              multiline
              maw={260}
              withArrow
            >
              <Badge
                size="sm"
                variant="default"
                tt="none"
                leftSection={<IconLock size={10} aria-hidden />}
              >
                Internal
              </Badge>
            </Tooltip>
          )}
        </Group>
        <Text size="xs" c="dimmed">
          {code} · {describeDataType(propertyType)}
          {assignment.plugin &&
            ` · set by the script ${assignment.plugin.name}`}
        </Text>
        {error ? (
          <Text size="xs" c="danger" role="alert">
            {error}
          </Text>
        ) : (
          warning &&
          !isRemoved && (
            <Text size="xs" c="warning" role="status">
              {warning}
            </Text>
          )
        )}
      </Table.Td>
      {isRemoved ? (
        // What happens to it, with the way back.
        <Table.Td colSpan={canLimitValues ? 5 : 3}>
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" c="dimmed">
              Removed when you save
            </Text>
            <Button
              size="compact-sm"
              variant="default"
              flex="none"
              aria-label={`Undo removal of ${label}`}
              onClick={onRestore}
            >
              Undo
            </Button>
          </Group>
        </Table.Td>
      ) : (
        <>
          {/* Settings that openBIS checks when someone saves an entity. */}
          <Table.Td>
            <Checkbox
              aria-label={`${label} is mandatory`}
              checked={assignment.mandatory}
              // Nobody could fill in what a script sets.
              disabled={isLocked || isComputed || !canBeMandatory}
              onChange={(event) =>
                onChange({ mandatory: event.currentTarget.checked })
              }
            />
          </Table.Td>
          {canLimitValues && (
            <>
              <Table.Td>
                <Checkbox
                  aria-label={`${label} is unique`}
                  checked={assignment.unique ?? false}
                  disabled={isLocked}
                  onChange={(event) =>
                    onChange({ unique: event.currentTarget.checked })
                  }
                />
              </Table.Td>
              <Table.Td>
                <Stack gap={4}>
                  <Select
                    size="xs"
                    aria-label={`Allowed values of ${label}`}
                    data={patternTypes}
                    value={patternType}
                    allowDeselect={false}
                    disabled={
                      isLocked ||
                      (patternType === "NONE" && !canHavePattern(propertyType))
                    }
                    onChange={(value) =>
                      value &&
                      onChange({ patternType: value as PropertyPatternType })
                    }
                  />
                  {patternType !== "NONE" && (
                    <TextInput
                      size="xs"
                      aria-label={patternLabel}
                      placeholder={
                        getPatternHelp(patternType, propertyType.dataType)
                          .examples[0].pattern
                      }
                      autoComplete="off"
                      spellCheck={false}
                      value={assignment.pattern ?? ""}
                      error={patternError}
                      disabled={isLocked}
                      onChange={(event) =>
                        onChange({ pattern: event.currentTarget.value })
                      }
                      onBlur={onPatternLeave}
                      rightSection={
                        <PatternHint
                          label={patternLabel}
                          patternType={patternType}
                          dataType={propertyType.dataType}
                        />
                      }
                    />
                  )}
                </Stack>
              </Table.Td>
            </>
          )}
          {/* Whether forms show it. */}
          <Table.Td>
            <Checkbox
              aria-label={`${label} is in the edit form`}
              checked={assignment.showInEditView}
              disabled={isLocked}
              onChange={(event) =>
                onChange({ showInEditView: event.currentTarget.checked })
              }
            />
          </Table.Td>
          {/* Everything else, also for who cannot drag. */}
          <Table.Td ps={0} w={36}>
            {!(isReadOnly && isInternal) && (
              <Menu position="bottom-end" withinPortal>
                <Menu.Target>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    aria-label={`Actions for ${label}`}
                  >
                    <IconDotsVertical size={16} aria-hidden />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  {!isReadOnly && (
                    <>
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
                    </>
                  )}
                  {!isLocked && targets.length > 0 && (
                    <Menu.Sub>
                      <Menu.Sub.Target>
                        <Menu.Sub.Item
                          leftSection={
                            <IconFolderSymlink size={14} aria-hidden />
                          }
                        >
                          Move to section
                        </Menu.Sub.Item>
                      </Menu.Sub.Target>
                      <Menu.Sub.Dropdown
                        mah={320}
                        style={{ overflowY: "auto" }}
                      >
                        {targets.map(({ id, name }) => (
                          <Menu.Item key={id} onClick={() => onMoveTo(id)}>
                            {name}
                          </Menu.Item>
                        ))}
                      </Menu.Sub.Dropdown>
                    </Menu.Sub>
                  )}
                  {!isInternal && (
                    <Menu.Item
                      color="danger"
                      leftSection={<IconTrash size={14} aria-hidden />}
                      onClick={onRemove}
                    >
                      Remove from type
                    </Menu.Item>
                  )}
                </Menu.Dropdown>
              </Menu>
            )}
          </Table.Td>
        </>
      )}
    </Table.Tr>
  );
}
