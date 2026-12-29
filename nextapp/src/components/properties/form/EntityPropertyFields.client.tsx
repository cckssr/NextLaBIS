"use client";

import { Alert, Box, Button, Fieldset, Stack, Text } from "@mantine/core";
import {
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";

import { groupBySection, withValue } from "@/lib/properties/form/formSections";
import { propertyFieldKey } from "@/lib/properties/form/formValues";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import type { SearchObjects } from "@/lib/objects/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import type { PropertyProposal } from "@/lib/properties/form/propertyProposal";
import { announceSectionToggle } from "@/components/shared/CollapsibleSection/sectionEvents";
import {
  useEntityEdit,
  useEntityEditPart,
} from "@/components/shared/EntityEdit/entityEditContext";
import { formatCount } from "@/lib/utils/pluralize";
import classes from "./EntityPropertyFields.module.css";
import {
  PropertyDraftNotice,
  UnrestorableChanges,
} from "./PropertyDraftNotice.client";
import { PropertyFieldGrid } from "./PropertyFieldGrid.client";
import { PropertySections } from "./PropertySections.client";
import { useFieldLeave } from "./useFieldLeave";
import { usePropertyFocus } from "./usePropertyFocus";
import { usePropertyForm } from "./usePropertyForm";

export interface EntityPropertyFieldsProps {
  /** Property assignments of the entity's type; keep the reference stable. */
  assignments: readonly PropertyAssignment[];
  /**
   * Raw values as loaded. Read once: give the provider a `key` that changes
   * with the entity.
   */
  properties: RawPropertyValues;
  /** Objects that the values of OBJECT properties refer to. */
  objects: readonly ObjectReferenceOption[];
  /** Finds objects for OBJECT properties; by default the server does. */
  onSearchObjects?: SearchObjects;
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
  /**
   * The entity does not exist yet: `properties` are values to start with, and
   * only those are marked when they change.
   */
  isNew?: boolean;
  /**
   * Starts editing with these values as unsaved changes, once the user has
   * decided about an earlier draft. Read once.
   */
  proposals?: readonly PropertyProposal[];
}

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
 *   Coming back to a tab with unsaved changes restores them without asking.
 * - `proposals`, e.g. old values from the history, start editing with them.
 * - Enter does not save: barcode scanners can send it after a value.
 *
 * Decisions: Storybook page "Properties/Introduction", section Entity form.
 */
export function EntityPropertyFields({
  assignments,
  properties,
  objects,
  onSearchObjects,
  draftKey,
  anchorPrefix,
  isNew,
  proposals,
}: EntityPropertyFieldsProps) {
  const formId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const { mode, frozen, saving, resume, startEditing } = useEntityEdit();
  const form = usePropertyForm({
    assignments,
    properties,
    objects,
    draftKey,
    frozen,
  });
  const { foundDraft, storedRaw, errors, changedKeys } = form;
  const trackLeaving = useFieldLeave(form.leaveField);
  const { focusForm, focusFirstError, focusField } = usePropertyFocus(rootRef);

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

  /** What the bar lists, in form order. */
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
      loading: form.draftLoading,
    },
    {
      prepare: form.prepare,
      applyResult: form.applyResult,
      discard: form.discard,
      focus: handleStartFocus,
      focusFirstError,
      focusField,
    },
  );

  function handleRestore() {
    if (!foundDraft) return;
    form.restoreDraft(foundDraft.plan);
    startEditing();
    focusForm();
  }

  // Coming back to the tab; Discard in the bar still drops the changes.
  const resumeDraft = useEffectEvent(handleRestore);
  const isResuming = resume && foundDraft !== null;
  useEffect(() => {
    if (isResuming) resumeDraft();
  }, [isResuming]);

  // Values from elsewhere go on top of what the draft brought back.
  const openProposals = useRef(proposals);
  /** The field that gets the focus when editing starts, instead of the form. */
  const firstFocus = useRef<string | null>(null);
  const takeProposals = useEffectEvent(() => {
    const open = openProposals.current ?? [];
    if (open.length === 0) return;
    openProposals.current = undefined;
    // Loading the page again must not bring the values back.
    window.history.replaceState(null, "", window.location.pathname);
    if (frozen) return;
    const taken = open.filter(form.propose);
    if (taken.length === 0) return;
    const key = propertyFieldKey(taken[0].code);
    firstFocus.current = key;
    startEditing();
    // If the user is already editing, nothing else moves the focus.
    setTimeout(() => focusField(key));
  });
  const isDecided = !form.draftLoading && foundDraft === null;
  useEffect(() => {
    if (isDecided) takeProposals();
  }, [isDecided]);

  function handleStartFocus() {
    if (firstFocus.current === null) focusForm();
    else focusField(firstFocus.current);
    firstFocus.current = null;
  }

  function handleDiscardFound() {
    form.discardFoundDraft();
    focusForm();
  }

  /** Labels in form order, also of empty fields that view mode leaves out. */
  function labelsOf(codes: readonly string[]): string[] {
    return groupBySection(assignments)
      .flatMap((section) => section.assignments)
      .filter((a) => codes.includes(a.propertyType.code))
      .map((a) => a.propertyType.label);
  }

  if (assignments.length === 0) {
    return (
      <Text
        size="sm"
        c="dimmed"
        // Other parts of the page can still be edited; the focus goes here.
        ref={rootRef as RefObject<HTMLParagraphElement | null>}
        className={classes.root}
        tabIndex={-1}
      >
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
        {foundDraft && !isResuming && (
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
            {/* Nothing to show or edit. */}
            {sections.length === 0 && (
              <Text size="sm" c="dimmed">
                {mode === "view"
                  ? "No property has a value."
                  : "No property can be edited here."}
              </Text>
            )}
            {/* One group per section, separated by a line. */}
            <PropertySections
              sections={sections}
              anchorPrefix={anchorPrefix}
              idPrefix={formId}
              renderFields={(group) => (
                <PropertyFieldGrid
                  assignments={group}
                  form={form}
                  mode={mode}
                  onSearchObjects={onSearchObjects}
                  idPrefix={formId}
                  trackLeaving={trackLeaving}
                  onUseStored={handleUseStored}
                  isNew={isNew}
                />
              )}
            />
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
              : `Show ${formatCount(emptyCount, "empty field")}`}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
