"use client";

import { Chip, Group, Stack, Text, Title } from "@mantine/core";
import { useId, useMemo, useState } from "react";

import { pastValuesHref } from "@/lib/history/historyView";
import type { EntityStateOverview } from "@/lib/history/model";
import { groupBySection } from "@/lib/properties/form/formSections";
import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatPropertyValue } from "@/lib/properties/format/formatPropertyValue";
import type { PropertyAssignment } from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { PropertyFieldGrid } from "@/components/properties/form/PropertyFieldGrid.client";
import { PropertySections } from "@/components/properties/form/PropertySections.client";
import { usePropertyForm } from "@/components/properties/form/usePropertyForm";
import { StateSelectionBar } from "./StateSelectionBar.client";
import { StateValueNote } from "./StateValueNote.client";

export interface StatePropertiesProps {
  state: EntityStateOverview;
}

/**
 * The properties of an entity at an earlier time, with the fields of its page.
 * Below a value that is another one today stands the one of today. Properties
 * that were empty and still are, are left out. The user can select any of the
 * old values, and then edit the entity with them.
 */
export function StateProperties({ state }: StatePropertiesProps) {
  const { kind, permId, time, assignments, properties, differences } = state;
  const { objects, canEdit } = state;
  const idPrefix = useId();
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const form = usePropertyForm({ assignments, properties, objects });

  const sections = useMemo(
    () =>
      groupBySection(
        assignments.filter(
          ({ propertyType: { code } }) =>
            code in differences ||
            (!onlyDifferences && !isEmptyRawValue(properties[code])),
        ),
      ),
    [assignments, properties, differences, onlyDifferences],
  );
  const hasDifferences = Object.keys(differences).length > 0;

  function renderNote(assignment: PropertyAssignment) {
    const { propertyType } = assignment;
    const { code, label } = propertyType;
    const difference = differences[code];
    if (!difference) return null;
    const canUse =
      canEdit &&
      getPropertyLock(assignment, properties[code]) === null &&
      !isEmptyRawValue(properties[code]);
    return (
      <StateValueNote
        label={label}
        difference={difference}
        todayText={
          difference.type === "property"
            ? formatPropertyValue(propertyType, difference.after, {
                locale,
                timeZone,
                objects,
              })
            : null
        }
        selected={selected.includes(code)}
        onSelect={
          canUse
            ? (isSelected) =>
                setSelected((current) =>
                  isSelected
                    ? [...current, code]
                    : current.filter((other) => other !== code),
                )
            : undefined
        }
      />
    );
  }

  return (
    <Stack gap="lg" component="section" aria-label="Properties">
      {/* Heading, and the choice of what to show. */}
      <Group justify="space-between">
        <Title order={2} size="h3">
          Properties
        </Title>
        {hasDifferences && (
          <Chip
            size="xs"
            variant="outline"
            checked={onlyDifferences}
            onChange={setOnlyDifferences}
          >
            Only differences
          </Chip>
        )}
      </Group>
      {sections.length === 0 && (
        <Text size="sm" c="dimmed">
          No property had a value.
        </Text>
      )}
      {/* The fields as on the page of the entity. */}
      <PropertySections
        sections={sections}
        idPrefix={idPrefix}
        renderFields={(group) => (
          <PropertyFieldGrid
            assignments={group}
            form={form}
            mode="view"
            idPrefix={idPrefix}
            renderNote={renderNote}
          />
        )}
      />
      {/* Leads to the form with the selected values. */}
      {selected.length > 0 && (
        <StateSelectionBar
          count={selected.length}
          editHref={pastValuesHref(kind, permId, { codes: selected, time })}
          onClear={() => setSelected([])}
        />
      )}
    </Stack>
  );
}
