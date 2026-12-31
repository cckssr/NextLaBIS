"use client";

import {
  Button,
  Loader,
  MultiSelect,
  Popover,
  Stack,
  Tooltip,
} from "@mantine/core";
import { IconColumns3 } from "@tabler/icons-react";
import { useState } from "react";

import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import type { LoadKindProperties } from "@/lib/search/model";
import { MAX_COLUMNS } from "@/lib/search/searchQuery";

export interface ColumnPickerProps {
  /** Of the results. */
  kind: TypedKind;
  /** Codes of the properties that are shown besides the searched ones. */
  columns: string[];
  onLoadProperties: LoadKindProperties;
  onChange: (columns: string[]) => void;
}

/**
 * Chooses properties to show as columns of the results. Those that are searched
 * are shown anyway.
 *
 * Client Component: keeps the choice until it is applied, and loads the list.
 */
export function ColumnPicker({
  kind,
  columns,
  onLoadProperties,
  onChange,
}: ColumnPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [chosen, setChosen] = useState(columns);
  const [types, setTypes] = useState<PropertyTypeDefinition[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  async function open() {
    setChosen(columns);
    setIsOpen(true);
    setHasFailed(false);
    try {
      setTypes((await onLoadProperties(kind)).propertyTypes);
    } catch {
      setHasFailed(true);
    }
  }

  // Of a linked object, the results have only the permId.
  const choices = (types ?? [])
    .filter(({ dataType }) => dataType !== "OBJECT")
    .map(({ code, label }) => ({ value: code, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const unknown = chosen
    .filter((code) => !choices.some(({ value }) => value === code))
    .map((code) => ({ value: code, label: code }));

  return (
    <Popover
      opened={isOpen}
      onChange={setIsOpen}
      position="bottom-end"
      width={320}
      trapFocus
    >
      <Popover.Target>
        <Tooltip
          label="Choose properties to show in the table"
          withArrow
          disabled={isOpen}
        >
          <Button
            size="xs"
            variant="subtle"
            leftSection={<IconColumns3 size={14} aria-hidden />}
            onClick={() => (isOpen ? setIsOpen(false) : void open())}
          >
            Columns
          </Button>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="sm">
          <MultiSelect
            label="Properties to show"
            description="Those that are searched are shown anyway"
            searchable
            limit={50}
            maxValues={MAX_COLUMNS}
            nothingFoundMessage="Nothing found"
            // Inside the popover: a click in a list elsewhere would close it.
            comboboxProps={{ withinPortal: false }}
            error={hasFailed && "Could not be loaded. Open it again to retry."}
            rightSection={
              !types && !hasFailed ? <Loader size={16} /> : undefined
            }
            data={[...unknown, ...choices]}
            value={chosen}
            onChange={setChosen}
            data-autofocus
          />
          <Button
            size="xs"
            onClick={() => {
              setIsOpen(false);
              onChange(chosen);
            }}
          >
            Apply
          </Button>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
