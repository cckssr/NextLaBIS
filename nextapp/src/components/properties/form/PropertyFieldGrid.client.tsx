"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";

import type { SearchObjects } from "@/lib/objects/model";
import {
  getFieldSpans,
  getPropertyLayout,
  MAX_PROPERTY_COLUMNS,
  type FieldContent,
} from "@/lib/properties/form/fieldSpans";
import { propertyFieldKey } from "@/lib/properties/form/formValues";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import {
  formatPropertyText,
  formatPropertyValue,
} from "@/lib/properties/format/formatPropertyValue";
import type { PropertyAssignment } from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import type { PropertyFieldMode } from "../base/PropertyFieldProps";
import { PropertyChangeNote } from "./PropertyChangeNote.client";
import { PropertyField } from "./PropertyField.client";
import classes from "./PropertyFieldGrid.module.css";
import type { useFieldLeave } from "./useFieldLeave";
import type { usePropertyForm } from "./usePropertyForm";

/**
 * Per field, its columns in a form with 2, 3 and 4 columns. The stylesheet
 * picks the one that fits, so the layout is also right before hydration.
 */
function toSpanStyles(contents: readonly FieldContent[]): CSSProperties[] {
  const styles: Record<string, number>[] = contents.map(() => ({}));
  for (let columns = 2; columns <= MAX_PROPERTY_COLUMNS; columns++) {
    getFieldSpans(contents, columns).forEach((span, index) => {
      styles[index][`--span-${columns}`] = span;
    });
  }
  return styles;
}

export interface PropertyFieldGridProps {
  /** The properties to show, in this order; keep the reference stable. */
  assignments: readonly PropertyAssignment[];
  /** State of the form the properties belong to. */
  form: ReturnType<typeof usePropertyForm>;
  mode: PropertyFieldMode;
  /** Finds objects for OBJECT properties; by default the server does. */
  onSearchObjects?: SearchObjects;
  /** Starts the ids of the inputs; unique per page. */
  idPrefix: string;
  /** Handlers that tell the form when the user has left a field; for editing. */
  trackLeaving?: ReturnType<typeof useFieldLeave>;
  /**
   * Puts the value in openBIS back into the field of this property code; for
   * editing.
   */
  onUseStored?: (code: string) => void;
  /**
   * What to say below a field in view mode, e.g. how its value compares to
   * another one. The field is then marked like a changed one.
   */
  renderNote?: (assignment: PropertyAssignment) => ReactNode;
  /**
   * The entity does not exist yet. Filling in an empty field is then no
   * change worth a mark; only values to start with can be changed.
   */
  isNew?: boolean;
}

/**
 * The fields of one section of a property form, in as many equal columns as
 * fit. Long values take the columns that a row has left (`getFieldSpans`);
 * the stored value decides, so a field keeps its width while typing.
 *
 * A changed field is marked and shows the value in openBIS below. The
 * attributes `data-property`, `data-invalid`, and `data-conflict` are how
 * `usePropertyFocus` finds a field.
 */
export function PropertyFieldGrid({
  assignments,
  form,
  mode,
  onSearchObjects,
  idPrefix,
  trackLeaving,
  onUseStored,
  renderNote,
  isNew = false,
}: PropertyFieldGridProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const { storedRaw, errors, changedKeys, objects } = form;

  const spanStyles = useMemo(
    () =>
      toSpanStyles(
        assignments.map(({ propertyType }) => ({
          layout: getPropertyLayout(propertyType),
          text: formatPropertyText(propertyType, storedRaw[propertyType.code], {
            locale,
            timeZone,
            objects,
          }),
        })),
      ),
    [assignments, storedRaw, locale, timeZone, objects],
  );

  /** Value in openBIS, for comparison with the one in the field. */
  function storedText({ propertyType }: PropertyAssignment): string | null {
    return formatPropertyValue(propertyType, storedRaw[propertyType.code], {
      locale,
      timeZone,
      objects,
    });
  }

  return (
    <div className={classes.container}>
      <div className={classes.grid}>
        {assignments.map((assignment, index) => {
          const { code, label } = assignment.propertyType;
          const key = propertyFieldKey(code);
          const error = errors[key] ?? null;
          const conflict = form.hasConflict(code);
          const changed =
            mode === "edit" &&
            changedKeys.has(key) &&
            !(isNew && isEmptyRawValue(storedRaw[code]));
          const note = mode === "view" ? renderNote?.(assignment) : null;
          return (
            <div
              key={`${key}-${form.getRevision(key)}`}
              className={classes.field}
              style={spanStyles[index]}
              data-property={code}
              data-invalid={error !== null || undefined}
              data-conflict={conflict || undefined}
              data-changed={changed || Boolean(note) || undefined}
              {...(mode === "edit" && trackLeaving?.(key))}
            >
              {/* The field that fits the data type. */}
              <PropertyField
                assignment={assignment}
                fieldKey={key}
                id={`${idPrefix}-${key}`}
                value={form.values[key] ?? null}
                invalid={form.invalid[key]}
                raw={storedRaw[code]}
                mode={mode}
                error={error}
                objects={objects}
                onSearchObjects={onSearchObjects}
                onPickObject={form.addObject}
                onChange={form.setValue}
                onValidationChange={form.setInputError}
                onInvalidInput={form.setInputText}
              />
              {/* The value in openBIS, while the field has another one. */}
              {(conflict || changed) && (
                <PropertyChangeNote
                  label={label}
                  storedText={storedText(assignment)}
                  conflict={conflict}
                  onUseStored={() => onUseStored?.(code)}
                />
              )}
              {note}
            </div>
          );
        })}
      </div>
    </div>
  );
}
