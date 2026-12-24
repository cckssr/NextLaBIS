"use client";

import { Alert, Box, Button, Group, Stack, Text, Title } from "@mantine/core";
import { IconAlertCircle, IconLock, IconPencil } from "@tabler/icons-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { formatRawList } from "../../../lib/properties/formatRawList";
import {
  groupBySection,
  propertySectionId,
} from "../../../lib/properties/formSections";
import { propertyFieldKey } from "../../../lib/properties/formValues";
import {
  PROPERTY_LAYOUT_SPAN,
  type PropertyAssignment,
  type RawPropertyValues,
} from "../../../lib/properties/model";
import {
  findObjectReference,
  type ObjectReferenceOption,
} from "../../../lib/properties/objectCodecs";
import { getPropertyLock } from "../../../lib/properties/propertyAccess";
import type { SaveProperties } from "../../../lib/properties/propertySave";
import type { PropertyFieldMode } from "../shared/PropertyFieldProps";
import classes from "./EntityPropertyForm.module.css";
import {
  PropertyDraftNotice,
  UnrestorableChanges,
} from "./PropertyDraftNotice.client";
import { PropertyField } from "./PropertyField.client";
import { usePropertyForm } from "./usePropertyForm";

export interface EntityPropertyFormProps {
  /** Property assignments of the entity's type; keep the reference stable. */
  assignments: readonly PropertyAssignment[];
  /**
   * Raw values as loaded. Read once: give the form a `key` that changes with
   * the entity.
   */
  properties: RawPropertyValues;
  /** Objects that OBJECT properties can resolve and offer. */
  objects: readonly ObjectReferenceOption[];
  /** Receives only the changed properties, `null` to unset one. */
  onSave: SaveProperties;
  /**
   * Mode at the start and after discarding; `edit` for a new entity.
   * @default "view"
   */
  initialMode?: PropertyFieldMode;
  /** A frozen entity cannot be edited: openBIS rejects every change. */
  frozen?: boolean;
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

/** Tells whether a crash would lose the changes. */
const DRAFT_HINT = {
  none: "",
  kept: ", kept in this browser",
  failed: ", no local backup available",
} as const;

function count(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/**
 * All properties of an entity (object, collection or dataset), in view and
 * edit mode ([#221](https://github.com/cckssr/NextLaBIS/issues/221)).
 *
 * - Sections are headings, properties follow their `ordinal`. The grid
 *   adapts to the form's own width.
 * - The whole entity switches to edit mode at once. Properties hidden in
 *   edit forms only show in view mode; other locked ones are read-only.
 * - Save sends only the changed properties. Missing mandatory values and
 *   input that does not parse block it and focus the first such field;
 *   errors of the server show at their field or above the buttons.
 * - With a `draftKey`, unsaved changes survive a crash or a closed tab. The
 *   form is locked until the user restores or discards a found draft.
 * - Enter does not save: barcode scanners can send it after a value.
 *
 * Decisions: Storybook page "Properties/Introduction", section Entity form.
 */
export function EntityPropertyForm({
  assignments,
  properties,
  objects,
  onSave,
  initialMode = "view",
  frozen = false,
  draftKey,
  anchorPrefix,
}: EntityPropertyFormProps) {
  const formId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const [requestedMode, setMode] = useState<PropertyFieldMode>(initialMode);
  const mode = frozen ? "view" : requestedMode;
  const [failedSaves, setFailedSaves] = useState(0);
  const form = usePropertyForm({
    assignments,
    properties,
    onSave,
    draftKey,
    frozen,
  });
  const { foundDraft } = form;

  const sections = useMemo(
    () =>
      groupBySection(
        mode === "edit"
          ? assignments.filter((a) => getPropertyLock(a) !== "hidden")
          : assignments,
      ),
    [assignments, mode],
  );

  // The button that switched the mode is gone afterwards; keep the focus in
  // the form, so keyboard users do not start over at the top of the page.
  const previousMode = useRef(mode);
  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    if (mode === "edit") rootRef.current?.focus({ preventScroll: true });
    else editButtonRef.current?.focus({ preventScroll: true });
  }, [mode]);

  useEffect(() => {
    if (failedSaves === 0) return;
    const field = rootRef.current?.querySelector("[data-invalid]");
    field?.querySelector<HTMLElement>(CONTROL)?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "nearest" });
  }, [failedSaves]);

  async function handleSave() {
    if (await form.save()) setMode("view");
    else setFailedSaves((n) => n + 1);
  }

  function handleDiscard() {
    form.discard();
    setMode(initialMode);
  }

  function handleRestore() {
    if (!foundDraft) return;
    form.restoreDraft(foundDraft.plan);
    setMode("edit");
    rootRef.current?.focus({ preventScroll: true });
  }

  function handleDiscardFound() {
    form.discardFoundDraft();
    rootRef.current?.focus({ preventScroll: true });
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
    const raw = properties[propertyType.code];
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
          <Alert color="yellow" title="Not restored">
            <UnrestorableChanges changes={form.unrestorable} />
          </Alert>
        )}
        {frozen ? (
          <Group gap="xs" wrap="nowrap" c="dimmed">
            <IconLock size={16} aria-hidden style={{ flexShrink: 0 }} />
            <Text size="sm">Frozen in openBIS, cannot be edited.</Text>
          </Group>
        ) : (
          mode === "view" &&
          !foundDraft && (
            <Group justify="flex-end">
              <Button
                ref={editButtonRef}
                variant="default"
                leftSection={<IconPencil size={16} aria-hidden />}
                onClick={() => setMode("edit")}
              >
                Edit
              </Button>
            </Group>
          )
        )}

        <fieldset
          className={classes.fieldset}
          disabled={form.saving || foundDraft !== null}
        >
          <Stack gap="xl">
            {sections.map(({ title, assignments: group }, index) => {
              const headingId =
                anchorPrefix !== undefined && title !== null
                  ? propertySectionId(anchorPrefix, title)
                  : `${formId}-section-${index}`;
              return (
                <Stack
                  key={title ?? ""}
                  component="section"
                  gap="sm"
                  aria-labelledby={title === null ? undefined : headingId}
                >
                  {title !== null && (
                    <Title order={3} size="h4" id={headingId}>
                      {title}
                    </Title>
                  )}
                  <div className={classes.grid}>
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
                        >
                          <PropertyField
                            assignment={assignment}
                            fieldKey={key}
                            id={`${formId}-${key}`}
                            value={form.values[key] ?? null}
                            invalid={form.invalid[key]}
                            raw={properties[code]}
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
                  </div>
                </Stack>
              );
            })}
          </Stack>
        </fieldset>

        {mode === "edit" && (
          <Stack gap="sm" className={classes.bar}>
            {form.formError && (
              <Alert
                role="alert"
                color="red"
                icon={<IconAlertCircle aria-hidden />}
                title="Not saved"
                style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}
              >
                {form.formError}
              </Alert>
            )}
            <Group justify="space-between" gap="sm">
              <Text
                size="sm"
                role="status"
                c={
                  form.errorCount > 0 ? "var(--mantine-color-error)" : "dimmed"
                }
              >
                {form.errorCount > 0
                  ? `${count(form.errorCount, "field needs", "fields need")} attention`
                  : form.changeCount > 0
                    ? `${count(form.changeCount, "unsaved change", "unsaved changes")}${DRAFT_HINT[form.draftStatus]}`
                    : "No changes"}
              </Text>
              <Group gap="sm">
                {/* A new entity has no view mode to go back to. */}
                {(form.changeCount > 0 || initialMode === "view") && (
                  <Button
                    variant="default"
                    onClick={handleDiscard}
                    disabled={form.saving || foundDraft !== null}
                  >
                    {form.changeCount > 0 ? "Discard" : "Cancel"}
                  </Button>
                )}
                <Button
                  onClick={handleSave}
                  loading={form.saving}
                  disabled={foundDraft !== null}
                >
                  Save
                </Button>
              </Group>
            </Group>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
