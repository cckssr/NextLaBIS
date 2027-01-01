"use client";

import { ActionIcon, Box, Button, Group, Input, Stack } from "@mantine/core";
import { IconPlus, IconX } from "@tabler/icons-react";
import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { LIST_ERRORS } from "@/lib/properties/codecs/listCodec";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import {
  readRepeatedEntries,
  toEntriesText,
  type RepeatedEntry,
} from "@/lib/properties/repeatedEntries";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import { propertyFieldIds } from "../base/propertyFieldIds";
import { usePropertyShellProps } from "../base/usePropertyShellProps";
import { useFieldLeave } from "../form/useFieldLeave";

/** Props of the field of an entry, apart from its value. */
export type EntryFieldProps = Omit<PropertyFieldProps<unknown>, "value">;

export interface RepeatedPropertyFieldProps extends PropertyFieldProps<
  readonly unknown[]
> {
  /** The multi-value property type. */
  propertyType: PropertyTypeDefinition;
  /** Renders the field of a single value. Keep the reference stable. */
  renderEntry: (
    entryType: PropertyTypeDefinition,
    props: EntryFieldProps,
    value: unknown,
  ) => ReactNode;
}

interface Row extends RepeatedEntry {
  id: number;
  /** The entry the row started with, if it did not parse. */
  stored?: RepeatedEntry["invalid"];
}

const isEmpty = ({ value, invalid }: Row) => value === null && !invalid;

/**
 * Input for multi-value properties without a picker
 * ([#749](https://github.com/cckssr/NextLaBIS/issues/749)): the field of the
 * single value, once per entry. To show the values, use
 * [ListPropertyField](?path=/docs/properties-fields-listpropertyfield--docs).
 *
 * - Enter goes to the next entry, and in the last one it adds one. *Add entry*
 *   does the same. In an array (*Add list*) Enter starts a new line, so only the button
 *   adds one.
 * - The Tab key leads through the entries to the next field.
 * - An empty entry does not count, and goes away when the user leaves the
 *   field. So the keyboard needs no button to remove one.
 *
 * It holds its entries itself, because the value has none that are empty or
 * wrong. Like the other fields, it needs a new `key` for a value from outside.
 *
 * Decisions: Storybook page "Properties/Introduction", section Lists.
 */
export function RepeatedPropertyField(props: RepeatedPropertyFieldProps) {
  const {
    code,
    propertyType,
    value,
    invalidValue,
    onChange,
    onFocus,
    onBlur,
    onValidationChange,
    onInvalidInput,
    mandatory,
    placeholder,
    hint,
    renderEntry,
  } = props;
  const shellProps = usePropertyShellProps(props);
  const ids = propertyFieldIds(shellProps.inputId);
  const [entryType] = useState(() => ({ ...propertyType, multiValue: false }));

  const [rows, setRows] = useState<Row[]>(() => {
    const entries = readRepeatedEntries(entryType, value, invalidValue);
    return (entries.length > 0 ? entries : [{ value: null }]).map(
      (entry, id) => ({ ...entry, stored: entry.invalid, id }),
    );
  });
  /** The rows after the last event; several can come before a render. */
  const current = useRef(rows);
  const nextId = useRef(rows.length);
  const focusId = useRef<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (focusId.current === null) return;
    focusRow(focusId.current);
    focusId.current = null;
  }, [rows]);

  function show(next: Row[]) {
    current.current = next;
    setRows(next);
  }

  /** Tells the form about the entries, like the field of a single value. */
  function report(next: Row[]) {
    const wrong = next.findIndex(({ invalid }) => invalid);
    if (wrong !== -1) {
      const error = next[wrong].invalid?.error ?? "";
      onValidationChange?.(LIST_ERRORS.entry(wrong, error));
      onInvalidInput?.(toEntriesText(entryType, next));
      return;
    }
    onValidationChange?.(null);
    const values = next.filter((row) => !isEmpty(row)).map((row) => row.value);
    onChange?.(values.length > 0 ? values : null);
  }

  function change(id: number, entry: (row: Row) => RepeatedEntry) {
    const next = current.current.map((row) =>
      row.id === id ? { id, ...entry(row) } : row,
    );
    show(next);
    report(next);
  }

  function focusRow(id: number) {
    boxRef.current
      ?.querySelector<HTMLElement>(
        `[data-entry="${id}"] :is(input:not([type=hidden]), textarea)`,
      )
      ?.focus();
  }

  function add() {
    const empty = current.current.find(isEmpty);
    if (empty) {
      focusRow(empty.id);
      return;
    }
    const id = nextId.current++;
    focusId.current = id;
    show([...current.current, { id, value: null }]);
  }

  function remove(id: number) {
    const index = current.current.findIndex((row) => row.id === id);
    const rest = current.current.filter((row) => row.id !== id);
    const next = rest.length > 0 ? rest : [newRow()];
    focusId.current = next[Math.min(index, next.length - 1)].id;
    show(next);
    report(next);
  }

  const newRow = (): Row => ({ id: nextId.current++, value: null });

  const trackLeaving = useFieldLeave(() => {
    const filled = current.current.filter((row) => !isEmpty(row));
    if (filled.length === current.current.length) return;
    if (filled.length > 0) show(filled);
    else if (current.current.length > 1) show(current.current.slice(0, 1));
  });

  function handleEnter(event: KeyboardEvent<HTMLElement>, index: number) {
    const { target, currentTarget } = event;
    if (
      event.key !== "Enter" ||
      event.nativeEvent.isComposing ||
      // Not in an array, nor in the calendar of a date.
      !(target instanceof HTMLInputElement && currentTarget.contains(target))
    )
      return;
    event.preventDefault();
    const next = rows[index + 1];
    if (next) focusRow(next.id);
    else add();
  }

  // Stable, so that typing renders only one entry.
  const latest = useRef({ change, remove });
  useLayoutEffect(() => {
    latest.current = { change, remove };
  });
  const changeRow = useCallback<typeof change>(
    (id, entry) => latest.current.change(id, entry),
    [],
  );
  const removeRow = useCallback((id: number) => latest.current.remove(id), []);

  // An entry shows its error itself.
  const error = rows.some(({ invalid }) => invalid) ? undefined : props.error;

  return (
    <PropertyFieldShell {...shellProps}>
      <Stack
        ref={boxRef}
        role="group"
        aria-labelledby={ids.label}
        aria-describedby={error ? ids.error : hint ? ids.hint : undefined}
        gap={6}
        align="stretch"
        {...trackLeaving(code)}
      >
        {/* The entries. */}
        {rows.map((row, index) => (
          <Box
            key={row.id}
            data-entry={row.id}
            onKeyDown={(event) => handleEnter(event, index)}
          >
            <EntryRow
              row={row}
              inputId={
                index === 0
                  ? shellProps.inputId
                  : `${shellProps.inputId}-${row.id}`
              }
              label={`Entry ${index + 1}`}
              code={code}
              mandatory={mandatory && index === 0}
              removable={rows.length > 1 || !isEmpty(row)}
              placeholder={placeholder}
              entryType={entryType}
              renderEntry={renderEntry}
              onChange={changeRow}
              onRemove={removeRow}
              onFocus={onFocus}
              onBlur={onBlur}
            />
          </Box>
        ))}
        {/* Error of the whole property, else the hint. */}
        {error ? (
          <Input.Error id={ids.error}>{error}</Input.Error>
        ) : (
          hint && <Input.Description id={ids.hint}>{hint}</Input.Description>
        )}
        {/* Adds an entry. */}
        <Button
          variant="subtle"
          size="compact-sm"
          leftSection={<IconPlus size={14} aria-hidden />}
          onClick={add}
          aria-describedby={ids.label}
          style={{ alignSelf: "flex-start" }}
        >
          {entryType.dataType.startsWith("ARRAY_") ? "Add list" : "Add entry"}
        </Button>
      </Stack>
    </PropertyFieldShell>
  );
}

interface EntryRowProps extends Pick<
  EntryFieldProps,
  "code" | "label" | "mandatory" | "placeholder" | "onFocus" | "onBlur"
> {
  row: Row;
  inputId: string;
  removable: boolean;
  entryType: PropertyTypeDefinition;
  renderEntry: RepeatedPropertyFieldProps["renderEntry"];
  onChange: (id: number, entry: (row: Row) => RepeatedEntry) => void;
  onRemove: (id: number) => void;
}

/** One entry: its field, and a button that removes it. */
const EntryRow = memo(function EntryRow({
  row,
  inputId,
  label,
  removable,
  entryType,
  renderEntry,
  onChange,
  onRemove,
  ...common
}: EntryRowProps) {
  const { id, value, stored } = row;
  return (
    <Group gap={4} wrap="nowrap" align="flex-start">
      {/* The field of a single value. */}
      <Box flex={1} miw={0}>
        {renderEntry(
          entryType,
          {
            ...common,
            id: inputId,
            label,
            labelHidden: true,
            mode: "edit",
            invalidValue: stored?.text,
            error: stored?.error,
            onChange: (next) => onChange(id, () => ({ value: next })),
            onValidationChange: (error) =>
              onChange(id, (current) => ({
                value: current.value,
                ...(error !== null && {
                  invalid: { text: current.invalid?.text ?? "", error },
                }),
              })),
            onInvalidInput: (text) =>
              onChange(id, (current) => ({
                value: current.value,
                invalid: { error: current.invalid?.error ?? "", text },
              })),
          },
          value,
        )}
      </Box>
      {/* Only for the mouse: an emptied entry goes away as well. The chip of a
          BOOLEAN has such a button itself. */}
      {entryType.dataType !== "BOOLEAN" && (
        <ActionIcon
          variant="subtle"
          color="gray"
          mt={4}
          tabIndex={-1}
          aria-label={`Remove ${label.toLowerCase()}`}
          style={{ visibility: removable ? undefined : "hidden" }}
          onClick={() => onRemove(id)}
        >
          <IconX size={16} aria-hidden />
        </ActionIcon>
      )}
    </Group>
  );
});
