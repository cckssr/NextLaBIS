"use client";

import {
  Button,
  Combobox,
  Group,
  Stack,
  Text,
  useCombobox,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useMemo, useRef, useState } from "react";

import { describeDataType } from "@/lib/masterdata/describeAssignment";
import { filterTypes } from "@/lib/masterdata/filterTypes";
import type { PropertyTypeSummary } from "@/lib/masterdata/model";

/** More would make a server with hundreds of property types slow. */
const MAX_SHOWN = 50;

export interface AddPropertyButtonProps {
  /** Property types that the type does not have yet. */
  propertyTypes: readonly PropertyTypeSummary[];
  /** Where the property goes, for screen readers. */
  sectionName: string;
  loading: boolean;
  onAdd: (code: string) => void;
  /** Opens the form for one that does not exist yet. */
  onCreate: () => void;
}

/** Finds a property type and adds it to a section, which moves the focus there. */
export function AddPropertyButton({
  propertyTypes,
  sectionName,
  loading,
  onAdd,
  onCreate,
}: AddPropertyButtonProps) {
  const [search, setSearch] = useState("");
  const hasAdded = useRef(false);
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      // The focus goes to the new property instead.
      if (!hasAdded.current) combobox.focusTarget();
      hasAdded.current = false;
      setSearch("");
    },
    onDropdownOpen: () => combobox.focusSearchInput(),
  });
  const { dropdownOpened } = combobox;
  const found = useMemo(
    () => (dropdownOpened ? filterTypes(propertyTypes, search) : []),
    [dropdownOpened, propertyTypes, search],
  );

  return (
    <Combobox
      store={combobox}
      width={340}
      // A type with many sections would have as many lists.
      keepMounted={false}
      position="bottom-end"
      onOptionSubmit={(code) => {
        hasAdded.current = true;
        onAdd(code);
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target withAriaAttributes={false}>
        <Button
          size="compact-sm"
          variant="default"
          leftSection={<IconPlus size={14} aria-hidden />}
          aria-label={`Add property to ${sectionName}`}
          aria-haspopup="listbox"
          aria-expanded={dropdownOpened}
          loading={loading}
          onClick={() => combobox.toggleDropdown()}
        >
          Add property
        </Button>
      </Combobox.Target>
      <Combobox.Dropdown>
        {/* Text that the property types contain. */}
        <Combobox.Search
          aria-label="Find a property type"
          placeholder="Label, code, or description"
          value={search}
          onChange={(event) => {
            setSearch(event.currentTarget.value);
            combobox.updateSelectedOptionIndex();
          }}
        />
        {/* The first ones that match. */}
        {found.length > 0 ? (
          <Combobox.Options mah={280} style={{ overflowY: "auto" }}>
            {found.slice(0, MAX_SHOWN).map((type) => (
              <Combobox.Option value={type.code} key={type.code}>
                <Stack gap={0}>
                  <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                    {type.label}
                  </Text>
                  <Text
                    size="xs"
                    c="dimmed"
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {type.code} · {describeDataType(type)}
                  </Text>
                </Stack>
              </Combobox.Option>
            ))}
          </Combobox.Options>
        ) : (
          // A list without options would be an error for screen readers.
          <Combobox.Empty role="status">
            No property type matches
          </Combobox.Empty>
        )}
        {/* A way on when none of them fits. */}
        <Combobox.Footer>
          <Group justify="space-between" wrap="nowrap">
            <Button
              size="compact-sm"
              variant="subtle"
              leftSection={<IconPlus size={14} aria-hidden />}
              onClick={() => {
                hasAdded.current = true;
                combobox.closeDropdown();
                onCreate();
              }}
            >
              New property type
            </Button>
            {found.length > MAX_SHOWN && (
              <Text size="xs" c="dimmed">
                The first {MAX_SHOWN} of {found.length}
              </Text>
            )}
          </Group>
        </Combobox.Footer>
      </Combobox.Dropdown>
    </Combobox>
  );
}
