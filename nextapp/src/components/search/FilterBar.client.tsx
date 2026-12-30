"use client";

import {
  Button,
  Group,
  Menu,
  OverflowList,
  ScrollArea,
  Text,
} from "@mantine/core";
import { IconFilterPlus } from "@tabler/icons-react";
import { useState } from "react";

import type { FilterField } from "@/lib/search/searchFilters";
import { setFilter, type SearchFilter } from "@/lib/search/searchQuery";
import classes from "./FilterBar.module.css";
import { FilterPill } from "./FilterPill.client";

/** More rows than there can be. */
const ALL_ROWS = 100;

export interface FilterBarProps {
  /** All filters there are; every one in `filters` has its field. */
  fields: FilterField[];
  filters: SearchFilter[];
  onChange: (filters: SearchFilter[]) => void;
}

/**
 * The filters of a search on one row; a button shows those that do not fit.
 * The menu offers the filters that are not set yet: those for every entity, and
 * after a type was chosen, its properties.
 *
 * Client Component: remembers the filter being added.
 */
export function FilterBar({ fields, filters, onChange }: FilterBarProps) {
  const [addedId, setAddedId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const isSet = (id: string) => filters.some((filter) => filter.id === id);
  const free = fields.filter(({ id }) => !isSet(id));
  const common = free.filter(({ propertyType }) => !propertyType);
  const properties = free.filter(({ propertyType }) => propertyType);
  const typeField = fields.find(({ id }) => id === "type");
  const shown =
    addedId !== null && !isSet(addedId)
      ? [{ id: addedId, value: "" }, ...filters]
      : filters;

  const isAdding = shown.length > filters.length;

  const toItem = ({ id, label }: FilterField) => (
    <Menu.Item key={id} onClick={() => setAddedId(id)}>
      {label}
    </Menu.Item>
  );

  return (
    <Group
      role="group"
      aria-label="Filters"
      className={classes.bar}
      gap="xs"
      align="flex-start"
    >
      {/* Everything that can still be filtered by. */}
      <Menu position="bottom-start" width={280} shadow="md" returnFocus={false}>
        <Menu.Target>
          <Button
            size="xs"
            variant="default"
            flex="none"
            leftSection={<IconFilterPlus size={14} aria-hidden />}
          >
            Add filter
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <ScrollArea.Autosize mah={400} type="auto">
            {common.map(toItem)}
            {typeField && <Menu.Label>Properties</Menu.Label>}
            {properties.map(toItem)}
            {typeField && properties.length === 0 && (
              <Text size="sm" c="dimmed" px="sm" pb="xs">
                {isSet("type")
                  ? "No other property that all chosen types have"
                  : `Choose the ${typeField.label.toLowerCase()} first`}
              </Text>
            )}
          </ScrollArea.Autosize>
        </Menu.Dropdown>
      </Menu>
      {/* The filters that are set, and the one being added. */}
      <OverflowList
        className={classes.filters}
        gap="xs"
        data={shown}
        getItemKey={({ id }) => id}
        // A phone has no room for the one being added on the first row.
        maxRows={isExpanded || isAdding ? ALL_ROWS : 1}
        renderItem={({ id, value }) => {
          const field = fields.find((f) => f.id === id);
          return (
            field && (
              <FilterPill
                key={id}
                field={field}
                value={value}
                onChange={(next) => {
                  setAddedId(null);
                  onChange(setFilter(filters, id, next));
                }}
                onRemove={() => {
                  setAddedId(null);
                  if (isSet(id)) onChange(setFilter(filters, id, null));
                }}
              />
            )
          );
        }}
        renderOverflow={(hidden) => (
          <Button
            size="xs"
            variant="subtle"
            onClick={() => setIsExpanded(true)}
          >
            {hidden.length < shown.length
              ? `+${hidden.length} more`
              : `${hidden.length} filters`}
          </Button>
        )}
      />
      {filters.length > 1 && (
        <Button
          size="xs"
          variant="subtle"
          flex="none"
          onClick={() => {
            setIsExpanded(false);
            onChange([]);
          }}
        >
          Clear all
        </Button>
      )}
    </Group>
  );
}
