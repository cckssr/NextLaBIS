"use client";

import {
  Badge,
  Group,
  NavLink,
  Stack,
  Text,
  TextInput,
  Title,
  VisuallyHidden,
} from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type {
  EntityTypeChoice,
  TypedEntityKind,
} from "@/lib/entities/newEntity";
import { newEntityHref, toPlaceId } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";
import { filterEntityTypes, type FoundEntityType } from "./filterEntityTypes";
import { NewEntityBackLink } from "./NewEntityBackLink.client";
import { NewEntityKindNav } from "./NewEntityKindNav.client";
import classes from "./EntityTypePicker.module.css";

export interface EntityTypePickerProps extends EntityTypeChoice {
  /** Whether to offer spaces as another kind. */
  canCreateSpace?: boolean;
}

/** Types under one heading, each a link to its form. */
function TypeList({
  kind,
  title,
  found,
  placeId,
  parentId,
}: {
  kind: TypedEntityKind;
  title: string | null;
  found: FoundEntityType[];
  placeId?: string;
  parentId?: string;
}) {
  if (found.length === 0) return null;
  return (
    <Stack component="section" gap="xs">
      {title && (
        <Title order={2} size="h4" style={{ overflowWrap: "anywhere" }}>
          {title}
        </Title>
      )}
      <ul className={classes.list}>
        {found.map(({ type, matchedProperty }) => (
          <li key={type.code}>
            <NavLink
              component={Link}
              href={newEntityHref(kind, {
                typeCode: type.code,
                parentId,
                placeId,
              })}
              className={classes.type}
              label={<Text fw={500}>{type.code}</Text>}
              description={
                matchedProperty
                  ? `Has the field “${matchedProperty.label}”${matchedProperty.showCode ? ` (${matchedProperty.code})` : ""}`
                  : type.description
              }
              rightSection={
                <Group gap="xs" wrap="nowrap">
                  {type.isDefault && (
                    <Badge variant="default" tt="none">
                      Default
                    </Badge>
                  )}
                  {type.usedInPlace > 0 && (
                    <Text size="xs" c="dimmed">
                      {formatCount(
                        type.usedInPlace,
                        ENTITY_KIND_LABELS[kind].toLowerCase(),
                      )}
                    </Text>
                  )}
                </Group>
              }
            />
          </li>
        ))}
      </ul>
    </Stack>
  );
}

/**
 * First step of creating an object, a collection, or a dataset: which type.
 *
 * - The type the place is meant for and those it has already come first.
 * - The search also finds a type by the labels and codes of its fields, for users who do not
 *   know the types. Enter opens the only one left.
 * - Each type is a link, so its form can be bookmarked or opened in a new tab.
 */
export function EntityTypePicker({
  kind,
  place,
  types,
  parent,
  canCreateSpace = false,
}: EntityTypePickerProps) {
  const kindLabel = ENTITY_KIND_LABELS[kind].toLowerCase();
  const backTo = parent ? { kind: "OBJECT" as const, ...parent } : place;
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // On touch screens the keyboard would cover the list.
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const found = filterEntityTypes(
    types.toSorted((a, b) => a.code.localeCompare(b.code)),
    search,
  );
  const isLikely = ({ type }: FoundEntityType) =>
    type.isDefault || type.usedInPlace > 0;
  const likely = found
    .filter(isLikely)
    .sort(
      (a, b) =>
        Number(b.type.isDefault) - Number(a.type.isDefault) ||
        b.type.usedInPlace - a.type.usedInPlace,
    );
  const others = found.filter((item) => !isLikely(item));

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || !search.trim() || found.length !== 1) return;
    event.preventDefault();
    listRef.current?.querySelector("a")?.click();
  }

  return (
    <Stack gap="lg">
      {/* The way back, or what else can be created. */}
      {backTo ? (
        <NewEntityBackLink entity={backTo} />
      ) : (
        kind !== "DATASET" && (
          <NewEntityKindNav current={kind} canCreateSpace={canCreateSpace} />
        )
      )}
      <Stack gap={4}>
        <Title order={1} size="h2">
          New {kindLabel}
        </Title>
        <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {parent && `It becomes a child of ${parent.name ?? parent.code}. `}
          Choose a type. It decides which fields the {kindLabel} has.
        </Text>
      </Stack>
      {/* Search by code, description, and fields. */}
      <TextInput
        ref={inputRef}
        type="search"
        label="Find a type"
        placeholder="Name or code of a type or field"
        leftSection={<IconSearch size={16} aria-hidden />}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        onKeyDown={handleKeyDown}
        maw={480}
      />
      <VisuallyHidden role="status">
        {search.trim()
          ? formatCount(found.length, "type found", "types found")
          : ""}
      </VisuallyHidden>
      {/* The types: first what fits the place, then all others. */}
      <Stack gap="lg" ref={listRef}>
        {found.length === 0 && (
          <Text size="sm" c="dimmed">
            No type has “{search.trim()}” in its name, description, or fields.
          </Text>
        )}
        <TypeList
          kind={kind}
          title={`Used in ${place?.name ?? place?.code}`}
          found={likely}
          placeId={place ? toPlaceId(place) : undefined}
          parentId={parent?.permId}
        />
        <TypeList
          kind={kind}
          title={likely.length > 0 ? "Other types" : null}
          found={others}
          placeId={place ? toPlaceId(place) : undefined}
          parentId={parent?.permId}
        />
      </Stack>
    </Stack>
  );
}
