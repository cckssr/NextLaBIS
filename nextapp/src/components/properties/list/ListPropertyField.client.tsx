"use client";

import { Code, List, Pill, Text } from "@mantine/core";
import { useMemo, type ReactNode } from "react";

import { hyperlinkCodec } from "@/lib/properties/codecs/hyperlinkCodecs";
import {
  findObjectReference,
  type ObjectReferenceOption,
} from "@/lib/properties/codecs/objectCodecs";
import { findVocabularyTerm } from "@/lib/properties/codecs/vocabularyCodecs";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import {
  EMPTY_ENTRY,
  formatPropertyValue,
  LIST_LIMIT,
  toHiddenCountText,
  type PropertyValueFormat,
} from "@/lib/properties/format/formatPropertyValue";
import { toEntries } from "@/lib/properties/listEntries";
import {
  findListError,
  getEntryType,
  getListLayout,
  toListCopyText,
} from "@/lib/properties/listProperty";
import type {
  PropertyTypeDefinition,
  RawPropertyValue,
} from "@/lib/properties/model";
import type { PropertyFieldMode } from "../base/PropertyFieldProps";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import { ObjectSummary } from "../reference/ObjectSummary";
import { UnofficialBadge } from "../reference/VocabularyPropertyField.client";
import { HyperlinkView } from "../scalar/HyperlinkPropertyField.client";
import classes from "./ListPropertyField.module.css";

export interface ListPropertyFieldProps {
  /** An `ARRAY_*` or a multi-value property. */
  propertyType: PropertyTypeDefinition;
  /** The stored list. */
  raw: RawPropertyValue | undefined;
  /** Id the ids of the field derive from. */
  id: string;
  mode: PropertyFieldMode;
  /** Completes "Not editable: …" at the lock icon. */
  readOnlyReason?: string;
  /** Form-level or server error. */
  error?: string | null;
  /** Objects the entries of an OBJECT property can refer to. */
  objects: readonly ObjectReferenceOption[];
}

/**
 * Field for properties that hold several values: `ARRAY_*` and multi-value
 * properties. It is read-only: in edit mode it shows the list with a lock.
 *
 * - The numbers of an array follow each other, separated by semicolons,
 *   because a comma can be a decimal separator.
 * - Terms and short texts of a multi-value property are pills.
 * - Everything else has a line per entry: texts and timestamps of an array,
 *   links to objects, and the arrays of a multi-value array.
 *
 * Entries look as in the field of a single value. Long lists are cut and say
 * how many entries are missing; the copy button has all of them, one per
 * line. The first entry that does not parse is named below.
 *
 * Decisions: Storybook page "Properties/Introduction", section Lists.
 */
export function ListPropertyField({
  propertyType,
  raw,
  id,
  mode,
  readOnlyReason,
  error,
  objects,
}: ListPropertyFieldProps) {
  const copyText = useMemo(() => toListCopyText(raw), [raw]);
  const listError = useMemo(
    () => findListError(propertyType, raw, objects),
    [propertyType, raw, objects],
  );
  return (
    <PropertyFieldShell
      inputId={id}
      label={propertyType.label}
      description={propertyType.description}
      mode={mode}
      readOnly
      readOnlyReason={readOnlyReason}
      multiline
      isEmpty={toEntries(raw).length === 0}
      viewValue={
        <ListView propertyType={propertyType} raw={raw} objects={objects} />
      }
      copyText={copyText}
      error={listError ?? error}
    />
  );
}

/** The entries, placed as `getListLayout` says. */
function ListView({
  propertyType,
  raw,
  objects,
}: Pick<ListPropertyFieldProps, "propertyType" | "raw" | "objects">) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const format = { locale, timeZone, objects };
  const entryType = getEntryType(propertyType);
  if (!entryType) return null;

  const layout = getListLayout(propertyType);
  if (layout === "inline")
    return formatPropertyValue(propertyType, raw, format);

  const entries = toEntries(raw);
  const shown = entries.slice(0, LIST_LIMIT);
  const hiddenText = toHiddenCountText(entries.length);
  const hidden = hiddenText && (
    <Text size="sm" c="dimmed">
      {hiddenText}
    </Text>
  );

  if (layout === "pills") {
    return (
      <Pill.Group gap={4}>
        {/* Terms or short texts. */}
        {shown.map((entry, index) => (
          <Pill
            key={index}
            classNames={{ root: classes.pill, label: classes.pillLabel }}
          >
            {renderPill(entryType, entry, format)}
          </Pill>
        ))}
        {hidden}
      </Pill.Group>
    );
  }
  return (
    <>
      {/* A line per entry. */}
      <List listStyleType="none" size="sm" spacing={4}>
        {shown.map((entry, index) => (
          <List.Item key={index} className={classes.entry}>
            {renderLine(entryType, entry, format)}
          </List.Item>
        ))}
      </List>
      {hidden}
    </>
  );
}

const emptyEntry = (
  <Text span inherit c="dimmed">
    {EMPTY_ENTRY}
  </Text>
);

/** Content of a pill: the text, marked if it is an unofficial term. */
function renderPill(
  entryType: PropertyTypeDefinition,
  entry: RawPropertyValue,
  format: PropertyValueFormat,
): ReactNode {
  const term = findVocabularyTerm(
    entryType.vocabularyTerms ?? [],
    String(entry),
  );
  return (
    <>
      {formatPropertyValue(entryType, entry, format) ?? emptyEntry}
      {term?.official === false && <UnofficialBadge />}
    </>
  );
}

/** An entry with a line of its own, as the field of a single value shows it. */
function renderLine(
  entryType: PropertyTypeDefinition,
  entry: RawPropertyValue,
  format: PropertyValueFormat,
): ReactNode {
  const text = formatPropertyValue(entryType, entry, format);
  if (text === null) return emptyEntry;
  switch (entryType.dataType) {
    case "OBJECT": {
      const object = findObjectReference(String(entry), format.objects);
      return object ? <ObjectSummary object={object} link /> : text;
    }
    case "HYPERLINK": {
      // Only a valid link becomes one.
      const parsed = hyperlinkCodec.parse(entry);
      return parsed.ok && parsed.value !== null ? (
        <HyperlinkView url={parsed.value} />
      ) : (
        text
      );
    }
    case "XML":
    case "JSON":
      return <Code block>{text}</Code>;
    default:
      return text;
  }
}
