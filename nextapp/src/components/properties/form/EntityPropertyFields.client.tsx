"use client";

import {
  Alert,
  Box,
  Button,
  Divider,
  Fieldset,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Fragment, useId, useMemo, useRef } from "react";

import { formatRawList } from "../../../lib/properties/formatRawList";
import {
  groupBySection,
  propertySectionId,
} from "../../../lib/properties/formSections";
import { propertyFieldKey } from "../../../lib/properties/formValues";
import {
  PROPERTY_FIELD_MIN_WIDTH,
  PROPERTY_LAYOUT_SPAN,
  type PropertyAssignment,
  type RawPropertyValues,
} from "../../../lib/properties/model";
import {
  findObjectReference,
  type ObjectReferenceOption,
} from "../../../lib/properties/objectCodecs";
import { getPropertyLock } from "../../../lib/properties/propertyAccess";
import {
  useEntityEdit,
  useEntityEditPart,
} from "../../shared/EntityEdit/entityEditContext";
import classes from "./EntityPropertyFields.module.css";
import {
  PropertyDraftNotice,
  UnrestorableChanges,
} from "./PropertyDraftNotice.client";
import { PropertyField } from "./PropertyField.client";
import { useFieldLeave } from "./useFieldLeave";
import { usePropertyForm } from "./usePropertyForm";

/**
 * As many equal columns as fit into the form, at most four: a fifth would need
 * columns narrower than 20 %.
 */
const COLUMN_WIDTH = `max(${PROPERTY_FIELD_MIN_WIDTH}px, 20%)`;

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

/** First control of a field, skipping hidden inputs. */
const CONTROL = "input:not([type=hidden]), textarea";

/**
 * All properties of an entity (object, collection or dataset), as a part of
 * the page's edit mode
 * ([Shared/EntityEditProvider](?path=/docs/shared-entityeditprovider--docs)).
 *
 * - Sections are headings, properties follow their `ordinal`. The grid
 *   adapts to the form's own width.
 * - Properties hidden in edit forms only show in view mode; other locked
 *   ones are read-only.
 * - Checks each property when the user leaves its field: a missing mandatory
 *   value and input that does not parse show as error there, and block saving.
 * - Saves only the changed properties; errors of the server show at their
 *   field.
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

  const sections = useMemo(
    () =>
      groupBySection(
        mode === "edit"
          ? assignments.filter((a) => getPropertyLock(a) !== "hidden")
          : assignments,
      ),
    [assignments, mode],
  );

  function focus() {
    rootRef.current?.focus({ preventScroll: true });
  }

  function focusFirstError(): boolean {
    const root = rootRef.current;
    const field =
      root?.querySelector("[data-invalid]") ??
      root?.querySelector("[data-conflict]");
    if (!field) return false;
    field.querySelector<HTMLElement>(CONTROL)?.focus({ preventScroll: true });
    field.scrollIntoView({ block: "nearest" });
    return true;
  }

  useEntityEditPart(
    {
      changeCount: form.changeCount,
      errorCount: form.errorCount,
      locked: foundDraft !== null,
      backup: form.draftStatus,
    },
    {
      prepare: form.prepare,
      applyResult: form.applyResult,
      discard: form.discard,
      focus,
      focusFirstError,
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

  /** Value in openBIS, for comparison with a restored one. */
  function storedText({ propertyType }: PropertyAssignment): string {
    const raw = form.storedRaw[propertyType.code];
    const text = formatRawList(propertyType, raw);
    if (text === null) return "not set";
    return propertyType.dataType === "OBJECT"
      ? (findObjectReference(text, objects)?.code ?? text)
      : text;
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
        {form.unrestorable.length > 0 && (
          <Alert color="warning" title="Not restored">
            <UnrestorableChanges changes={form.unrestorable} />
          </Alert>
        )}

        <Fieldset
          variant="unstyled"
          // Browsers give a fieldset a margin and let wide content stretch it.
          mx={0}
          miw={0}
          disabled={saving || foundDraft !== null}
        >
          <Stack gap="lg">
            {sections.map(({ title, assignments: group }, index) => {
              const headingId =
                anchorPrefix !== undefined && title !== null
                  ? propertySectionId(anchorPrefix, title)
                  : `${formId}-section-${index}`;
              return (
                <Fragment key={title ?? ""}>
                  {index > 0 && <Divider />}
                  <Stack
                    component="section"
                    gap="sm"
                    aria-labelledby={title === null ? undefined : headingId}
                  >
                    {title !== null && (
                      <Title order={3} size="h4" id={headingId}>
                        {title}
                      </Title>
                    )}
                    <SimpleGrid
                      minColWidth={COLUMN_WIDTH}
                      spacing="md"
                      verticalSpacing={0}
                      className={classes.grid}
                    >
                      {group.map((assignment) => {
                        const { code, dataType } = assignment.propertyType;
                        const key = propertyFieldKey(code);
                        const error = form.getError(key);
                        return (
                          <div
                            key={`${key}-${form.getRevision(key)}`}
                            className={classes.field}
                            data-span={PROPERTY_LAYOUT_SPAN[dataType]}
                            data-property={code}
                            data-invalid={error !== null || undefined}
                            data-conflict={form.hasConflict(code) || undefined}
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
                            {form.hasConflict(code) && (
                              <Group gap="xs" mt={4} align="flex-start">
                                <Text
                                  size="xs"
                                  lineClamp={3}
                                  style={{ overflowWrap: "anywhere" }}
                                >
                                  Changed in openBIS since:{" "}
                                  <b>{storedText(assignment)}</b>
                                </Text>
                                <Button
                                  size="compact-xs"
                                  variant="default"
                                  aria-label={`Use the openBIS value for ${assignment.propertyType.label}`}
                                  onClick={() => form.takeStoredValue(code)}
                                >
                                  Use this value
                                </Button>
                              </Group>
                            )}
                          </div>
                        );
                      })}
                    </SimpleGrid>
                  </Stack>
                </Fragment>
              );
            })}
          </Stack>
        </Fieldset>
      </Stack>
    </Box>
  );
}
