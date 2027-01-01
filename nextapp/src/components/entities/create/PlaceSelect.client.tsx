"use client";

import {
  Select,
  Stack,
  Text,
  type ComboboxItem,
  type SelectProps,
} from "@mantine/core";
import { useMemo } from "react";

import type { CreatableKind, EntityPlace } from "@/lib/entities/newEntity";
import { toPlaceId } from "@/lib/utils/entityHref";
import { usePropertySelect } from "@/components/properties/base/usePropertySelect";

/** Places shown at once; typing narrows the list. */
const PLACE_LIMIT = 50;

/** What the place of each kind is called. */
export const PLACE_LABELS: Record<CreatableKind, string> = {
  PROJECT: "Space",
  COLLECTION: "Project",
  OBJECT: "Project or collection",
};

export interface PlaceSelectProps extends Pick<
  SelectProps,
  "label" | "error" | "disabled" | "rightSection" | "ref"
> {
  places: readonly EntityPlace[];
  /** The place (`toPlaceId`), `null` until one is chosen. */
  value: string | null;
  onChange: (placeId: string | null) => void;
}

/**
 * Chooses where an entity is: a space, a project, or a collection. It is found
 * by name, code, and path; the path tells places with the same name apart.
 */
export function PlaceSelect({
  places,
  value,
  onChange,
  label,
  ...inputProps
}: PlaceSelectProps) {
  const byId = useMemo(
    () => new Map(places.map((place) => [toPlaceId(place), place])),
    [places],
  );
  const items = useMemo(
    () =>
      places.map((place) => ({
        value: toPlaceId(place),
        label: place.name ?? place.code,
      })),
    [places],
  );
  const select = usePropertySelect({
    items,
    searchText: (item: ComboboxItem) => {
      const { name, identifier } = byId.get(item.value) ?? {};
      return `${name ?? ""} ${identifier ?? item.label}`;
    },
    value,
    nothingFound: `No matching ${String(label).toLowerCase()}`,
    onChange,
  });

  return (
    <Select
      {...select}
      {...inputProps}
      label={label}
      withAsterisk
      aria-required
      placeholder="Search by name or code"
      description={value ? byId.get(value)?.identifier : undefined}
      inputWrapperOrder={["label", "input", "description", "error"]}
      limit={PLACE_LIMIT}
      renderOption={({ option }) => {
        const place = byId.get(option.value);
        return (
          <Stack gap={0} miw={0} style={{ overflowWrap: "anywhere" }}>
            <Text size="sm">{option.label}</Text>
            {place?.identifier && (
              <Text size="xs" c="dimmed">
                {place.identifier}
              </Text>
            )}
          </Stack>
        );
      }}
    />
  );
}
