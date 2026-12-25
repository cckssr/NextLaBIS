"use client";

import {
  Alert,
  Box,
  Button,
  Divider,
  Fieldset,
  Stack,
  Text,
} from "@mantine/core";
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { useDisplayLocale } from "../../../lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "../../../lib/properties/format/displayTimeZoneContext";
import {
  getFieldSpans,
  MAX_PROPERTY_COLUMNS,
  type FieldContent,
} from "../../../lib/properties/form/fieldSpans";
import {
  formatPropertyText,
  formatPropertyValue,
} from "../../../lib/properties/format/formatPropertyValue";
import {
  groupBySection,
  propertySectionId,
  withValue,
} from "../../../lib/properties/form/formSections";
import {
  codeFromFieldKey,
  propertyFieldKey,
} from "../../../lib/properties/form/formValues";
import {
  PROPERTY_LAYOUT,
  type PropertyAssignment,
  type RawPropertyValues,
} from "../../../lib/properties/model";
import type { ObjectReferenceOption } from "../../../lib/properties/codecs/objectCodecs";
import { getPropertyLock } from "../../../lib/properties/form/propertyAccess";
import { CollapsibleSection } from "../../shared/CollapsibleSection/CollapsibleSection.client";
import {
  announceSectionToggle,
  revealInSections,
} from "../../shared/CollapsibleSection/sectionEvents";
import {
  useEntityEdit,
  useEntityEditPart,
} from "../../shared/EntityEdit/entityEditContext";
import { countLabel } from "../../shared/EntityEdit/entityEditText";
import classes from "./EntityPropertyFields.module.css";
import { PropertyChangeNote } from "./PropertyChangeNote.client";
import {
  PropertyDraftNotice,
  UnrestorableChanges,
} from "./PropertyDraftNotice.client";
import { PropertyField } from "./PropertyField.client";
import { useFieldLeave } from "./useFieldLeave";
import { usePropertyForm } from "./usePropertyForm";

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

export interface EntityPropertyFieldsProps {
  /** Property assignments of the entity's type; keep the reference stable. */
  assignments: readonly PropertyAssignment[];
  /**
   * Raw values as loaded. Read once: give the provider a `key` that changes
   * with the entity.
   */
  properties: RawPropertyValues;
  /** Objects that OBJECT properties can resolve and offer. */
  objects: readonly ObjectReferenceOption[];
  /**
   * Keeps unsaved changes in this browser under this key (`toDraftKey`), and
   * offers them again after a crash or a closed tab.
   */
  draftKey?: string;
  /**
   * Gives the section headings ids that links can use (`propertySectionId`).
   * Unique per page; without it the ids are generated.
   */
  anchorPrefix?: string;
}

/** Properties with the same section; those without one have no heading. */
function PropertyGroup({
  title,
  headingId,
  children,
}: {
  title: string | null;
  headingId: string;
  children: ReactNode;
}) {
  if (title === null) return <section>{children}</section>;
  return (
    <CollapsibleSection
      id={headingId}
      title={title}
      order={3}
      size="h4"
      gap="sm"
    >
      {children}
    </CollapsibleSection>
  );
}

/** First control of a field, skipping hidden inputs. */
const CONTROL = "input:not([type=hidden]), textarea";

/**
 * All properties of an entity (object, collection or dataset), as a part of
 * the page's edit mode
 * ([Shared/EntityEdit/EntityEditProvider](?path=/docs/shared-entityedit-entityeditprovider--docs)).
 *
 * - Sections are headings that open and close them, properties follow their
 *   `ordinal`. A field in a collapsed section is still saved, and its section
 *   opens when the bar leads to it.
 * - The columns adapt to the form's own width. Long values take the columns
 *   that a row has left. The stored value decides, so a field keeps its width
 *   on *Edit* and while typing.
 * - View mode leaves out properties without a value, and sections without any
 *   field; a button below the form shows them.
 * - Properties hidden in edit forms only show in view mode; other locked
 *   ones are read-only.
 * - Checks each property when the user leaves its field: a missing mandatory
 *   value and input that does not parse show as error there, and block saving.
 * - Saves only the changed properties; errors of the server show at their
 *   field.
 * - A changed field is marked and names the value in openBIS, with a button
 *   to go back to it.
 * - A property someone else changed in the meantime shows both values.
 * - With a `draftKey`, unsaved changes survive a crash or a closed tab. The
 *   page cannot be edited until the user restores or discards a found draft.
 * - Enter does not save: barcode scanners can send it after a value.
 *
 * Decisions: Storybook page "Properties/Introduction", section Entity form.
 */
export function EntityPropertyFields({
  assignments,
  properties,
  objects,
  draftKey,
  anchorPrefix,
}: EntityPropertyFieldsProps) {
  const formId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const { mode, frozen, saving, startEditing } = useEntityEdit();
  const form = usePropertyForm({ assignments, properties, draftKey, frozen });
  const { foundDraft } = form;
  const trackLeaving = useFieldLeave(form.leaveField);
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();

  const { storedRaw } = form;
  const [emptyShown, setEmptyShown] = useState(false);
  const filled = useMemo(
    () => withValue(assignments, storedRaw),
    [assignments, storedRaw],
  );
  const emptyCount = assignments.length - filled.length;

  const sections = useMemo(() => {
    if (mode === "edit") {
      return groupBySection(
        assignments.filter((a) => getPropertyLock(a) !== "hidden"),
      );
    }
    return groupBySection(emptyShown ? assignments : filled);
  }, [assignments, filled, mode, emptyShown]);

  // The navigation of the page lists the headings.
  useEffect(announceSectionToggle, [sections]);

  /** Columns of each field, per property code. */
  const spanStyles = useMemo(
    () =>
      new Map(
        sections.flatMap(({ assignments: group }) => {
          const styles = toSpanStyles(
            group.map(({ propertyType }) => ({
              layout: PROPERTY_LAYOUT[propertyType.dataType],
              text: formatPropertyText(
                propertyType,
                storedRaw[propertyType.code],
                { locale, timeZone, objects },
              ),
            })),
          );
          return group.map(
            ({ propertyType }, index) =>
              [propertyType.code, styles[index]] as const,
          );
        }),
      ),
    [sections, storedRaw, locale, timeZone, objects],
  );

  /** What the bar lists, in form order. */
  const { errors, changedKeys } = form;
  const editFields = useMemo(
    () =>
      sections
        .flatMap((section) => section.assignments)
        .map(({ propertyType: { code, label } }) => {
          const key = propertyFieldKey(code);
          return {
            key,
            label,
            changed: changedKeys.has(key),
            hasError: key in errors,
          };
        })
        .filter((field) => field.changed || field.hasError),
    [sections, changedKeys, errors],
  );

  function focus() {
    if (!rootRef.current) return;
    revealInSections(rootRef.current);
    rootRef.current.focus({ preventScroll: true });
  }

  /** Focuses the first field that matches; `false` if there is none. */
  function focusMatch(selector: string): boolean {
    const field = rootRef.current?.querySelector(selector);
    if (!field) return false;
    revealInSections(field);
    field.querySelector<HTMLElement>(CONTROL)?.focus({ preventScroll: true });
    field.scrollIntoView({ block: "nearest" });
    return true;
  }

  const focusFirstError = () =>
    focusMatch("[data-invalid]") || focusMatch("[data-conflict]");

  const focusField = (key: string) =>
    focusMatch(`[data-property="${CSS.escape(codeFromFieldKey(key))}"]`);

  function handleUseStored(code: string) {
    form.takeStoredValue(code);
    // The button is gone and the field starts over; keep the focus there.
    setTimeout(() => focusField(propertyFieldKey(code)));
  }

  useEntityEditPart(
    {
      fields: editFields,
      locked: foundDraft !== null,
      backup: form.draftStatus,
    },
    {
      prepare: form.prepare,
      applyResult: form.applyResult,
      discard: form.discard,
      focus,
      focusFirstError,
      focusField,
    },
  );

  function handleRestore() {
    if (!foundDraft) return;
    form.restoreDraft(foundDraft.plan);
    startEditing();
    focus();
  }

  function handleDiscardFound() {
    form.discardFoundDraft();
    focus();
  }

  /** Labels in form order. */
  function labelsOf(codes: readonly string[]): string[] {
    return sections
      .flatMap((section) => section.assignments)
      .filter((a) => codes.includes(a.propertyType.code))
      .map((a) => a.propertyType.label);
  }

  /** Value in openBIS, for comparison with the one in the field. */
  function storedText({ propertyType }: PropertyAssignment): string | null {
    return formatPropertyValue(
      propertyType,
      form.storedRaw[propertyType.code],
      { locale, timeZone, objects },
    );
  }

  if (assignments.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        This type has no properties.
      </Text>
    );
  }

  return (
    <Box
      ref={rootRef}
      className={classes.root}
      role="group"
      aria-label="Properties"
      tabIndex={-1}
    >
      <Stack gap="lg">
        {/* Unsaved changes of an earlier visit: restore or discard them first. */}
        {foundDraft && (
          <PropertyDraftNotice
            savedAt={foundDraft.savedAt}
            restorable={labelsOf(Object.keys(foundDraft.plan.restore))}
            conflicts={labelsOf(foundDraft.plan.conflicts)}
            dropped={foundDraft.plan.dropped}
            onRestore={handleRestore}
            onDiscard={handleDiscardFound}
          />
        )}
        {/* What Restore could not bring back. */}
        {form.unrestorable.length > 0 && (
          <Alert color="warning" title="Not restored">
            <UnrestorableChanges changes={form.unrestorable} />
          </Alert>
        )}

        {/* The fields, by section; locked while saving or a draft is open. */}
        <Fieldset
          variant="unstyled"
          // Browsers give a fieldset a margin and let wide content stretch it.
          mx={0}
          miw={0}
          disabled={saving || foundDraft !== null}
        >
          <Stack gap="lg">
            {sections.length === 0 && (
              <Text size="sm" c="dimmed">
                {mode === "view"
                  ? "No property has a value."
                  : "No property can be edited here."}
              </Text>
            )}
            {sections.map(({ title, assignments: group }, index) => {
              const headingId =
                anchorPrefix !== undefined && title !== null
                  ? propertySectionId(anchorPrefix, title)
                  : `${formId}-section-${index}`;
              return (
                <Fragment key={title ?? ""}>
                  {index > 0 && <Divider />}
                  <PropertyGroup title={title} headingId={headingId}>
                    <div className={classes.container}>
                      <div className={classes.grid}>
                        {/* One field, with its old value below while it is changed. */}
                        {group.map((assignment) => {
                          const { code } = assignment.propertyType;
                          const key = propertyFieldKey(code);
                          const error = errors[key] ?? null;
                          const conflict = form.hasConflict(code);
                          const changed =
                            mode === "edit" && changedKeys.has(key);
                          return (
                            <div
                              key={`${key}-${form.getRevision(key)}`}
                              className={classes.field}
                              style={spanStyles.get(code)}
                              data-property={code}
                              data-invalid={error !== null || undefined}
                              data-conflict={conflict || undefined}
                              data-changed={changed || undefined}
                              {...(mode === "edit" && trackLeaving(key))}
                            >
                              <PropertyField
                                assignment={assignment}
                                fieldKey={key}
                                id={`${formId}-${key}`}
                                value={form.values[key] ?? null}
                                invalid={form.invalid[key]}
                                raw={form.storedRaw[code]}
                                mode={mode}
                                error={error}
                                objects={objects}
                                onChange={form.setValue}
                                onValidationChange={form.setInputError}
                                onInvalidInput={form.setInputText}
                              />
                              {(conflict || changed) && (
                                <PropertyChangeNote
                                  label={assignment.propertyType.label}
                                  storedText={storedText(assignment)}
                                  conflict={conflict}
                                  onUseStored={() => handleUseStored(code)}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </PropertyGroup>
                </Fragment>
              );
            })}
          </Stack>
        </Fieldset>

        {/* View mode leaves out empty fields; this shows them. */}
        {mode === "view" && emptyCount > 0 && (
          <Button
            variant="subtle"
            size="compact-sm"
            // The text starts where the fields do.
            ml={-8}
            style={{ alignSelf: "flex-start" }}
            onClick={() => setEmptyShown((shown) => !shown)}
          >
            {emptyShown
              ? "Hide empty fields"
              : `Show ${countLabel(emptyCount, "empty field", "empty fields")}`}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
