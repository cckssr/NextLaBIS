"use client";

import {
  Button,
  Group,
  Menu,
  OverflowList,
  ScrollArea,
  Text,
} from "@mantine/core";
import {
  IconChevronLeft,
  IconChevronRight,
  IconFilterPlus,
} from "@tabler/icons-react";
import { useState } from "react";

import type { LoadFilterChoices } from "@/lib/search/model";
import {
  chosenTypes,
  narrowPlaces,
  type FilterField,
} from "@/lib/search/searchFilters";
import { setFilter, type SearchFilter } from "@/lib/search/searchQuery";
import type { Relation, RelationId } from "@/lib/search/searchRelations";
import classes from "./FilterBar.module.css";
import { FilterPill } from "./FilterPill.client";
import { useFilterChoices } from "./useFilterChoices";

/** More rows than there can be. */
const ALL_ROWS = 100;

/** What the menu lists: the filters of a relative, or those of the results. */
interface MenuView {
  /** The one that is open, or was. */
  relation?: RelationId;
  isOpen: boolean;
}
const FIRST_VIEW: MenuView = { isOpen: false };

/** The item that had the focus is gone; without one, the arrow keys do nothing. */
const focusOnMount = (item: HTMLElement | null) => item?.focus();

export interface FilterBarProps {
  /** All filters there are; every one in `filters` has its field. */
  fields: FilterField[];
  filters: SearchFilter[];
  onChange: (filters: SearchFilter[]) => void;
  /** Loads the choices of a filter that has only the chosen ones. */
  onLoadChoices: LoadFilterChoices;
}

/**
 * The filters of a search on one row; a button shows those that do not fit.
 * The menu offers the filters that are not set yet: those for every entity,
 * after a type was chosen its properties, and the same for parents and children.
 *
 * Client Component: remembers the filter being added, and what the menu shows.
 */
export function FilterBar({
  fields,
  filters,
  onChange,
  onLoadChoices,
}: FilterBarProps) {
  const { loadChoices, withChoices } = useFilterChoices(onLoadChoices);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuView>(FIRST_VIEW);
  const [isExpanded, setIsExpanded] = useState(false);

  const isSet = (id: string) => filters.some((filter) => filter.id === id);
  const free = fields.filter(({ id }) => !isSet(id));
  const relations = [
    ...new Map(
      fields.flatMap(({ relation }) =>
        relation ? [[relation.id, relation] as const] : [],
      ),
    ).values(),
  ];
  const shownRelation = menu.isOpen
    ? relations.find(({ id }) => id === menu.relation)
    : undefined;
  const shown =
    addedId !== null && !isSet(addedId)
      ? [{ id: addedId, value: "" }, ...filters]
      : filters;

  const isAdding = shown.length > filters.length;

  const toItem = ({ id, label, ownLabel }: FilterField) => (
    <Menu.Item key={id} onClick={() => setAddedId(id)}>
      {ownLabel ?? label}
    </Menu.Item>
  );

  /** The filters for the results, or for the entities next to them. */
  function toItems(relation?: Relation) {
    const own = free.filter((field) => field.relation?.id === relation?.id);
    const prefix = relation ? `${relation.id}.` : "";
    const typeField = fields.find(({ id }) => id === `${prefix}type`);
    const hasChosenType = chosenTypes({ filters }, prefix).length > 0;
    const properties = own.filter(({ propertyType }) => propertyType);
    return (
      <>
        {own.filter(({ propertyType }) => !propertyType).map(toItem)}
        {typeField && <Menu.Label>Properties</Menu.Label>}
        {properties.map(toItem)}
        {typeField && properties.length === 0 && (
          <Text size="sm" c="dimmed" px="sm" pb="xs">
            {hasChosenType
              ? "No other property that all chosen types have"
              : `Choose the ${(typeField.ownLabel ?? typeField.label).toLowerCase()} first`}
          </Text>
        )}
      </>
    );
  }

  return (
    <Group
      role="group"
      aria-label="Filters"
      className={classes.bar}
      gap="xs"
      align="flex-start"
    >
      {/* Everything that can still be filtered by. */}
      <Menu
        position="bottom-start"
        width={280}
        shadow="md"
        returnFocus={false}
        onClose={() => setMenu(FIRST_VIEW)}
      >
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
          {/* The way back from the filters for a relative. */}
          {shownRelation && (
            <>
              <Menu.Item
                ref={focusOnMount}
                fw={500}
                leftSection={<IconChevronLeft size={14} aria-hidden />}
                closeMenuOnClick={false}
                onClick={() => setMenu({ ...menu, isOpen: false })}
              >
                {shownRelation.label}
              </Menu.Item>
              <Menu.Divider />
            </>
          )}
          <ScrollArea.Autosize mah={400} type="auto">
            {toItems(shownRelation)}
          </ScrollArea.Autosize>
          {/* What is next to the results; its filters replace this list. */}
          {!shownRelation && relations.length > 0 && (
            <>
              <Menu.Divider />
              {relations.map(({ id, label }) => (
                <Menu.Item
                  key={id}
                  ref={menu.relation === id ? focusOnMount : undefined}
                  rightSection={<IconChevronRight size={14} aria-hidden />}
                  closeMenuOnClick={false}
                  onClick={() => setMenu({ relation: id, isOpen: true })}
                >
                  {label}
                </Menu.Item>
              ))}
            </>
          )}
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
                field={narrowPlaces(
                  withChoices(field),
                  // While a search loads, only the loaded choices name a new space.
                  fields.map(withChoices),
                  filters,
                )}
                onLoadChoices={loadChoices}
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
