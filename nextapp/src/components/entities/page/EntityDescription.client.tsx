"use client";

import { Box, Fieldset, Text } from "@mantine/core";
import { useEffect, useEffectEvent, useId, useMemo, useRef } from "react";

import {
  DESCRIPTION_PROPERTY,
  toDescriptionPatch,
} from "@/lib/entities/descriptionProperty";
import { propertyFieldKey } from "@/lib/properties/form/formValues";
import { toPlainText } from "@/lib/richText/richTextValue";
import { PropertyChangeNote } from "@/components/properties/form/PropertyChangeNote.client";
import { PropertyDraftNotice } from "@/components/properties/form/PropertyDraftNotice.client";
import { usePropertyFocus } from "@/components/properties/form/usePropertyFocus";
import { usePropertyForm } from "@/components/properties/form/usePropertyForm";
import { ObjectLinkForm } from "@/components/properties/reference/ObjectLinkForm.client";
import {
  useEntityEdit,
  useEntityEditPart,
} from "@/components/shared/EntityEdit/entityEditContext";
import { RichTextInput } from "@/components/shared/RichText/RichTextInput.client";
import { RichTextView } from "@/components/shared/RichText/RichTextView.client";

const { code: CODE, assignments: ASSIGNMENTS } = DESCRIPTION_PROPERTY;
const FIELD_KEY = propertyFieldKey(CODE);
const LABEL = "Description";
const CHANGED = [
  { key: FIELD_KEY, label: LABEL, changed: true, hasError: false },
];
const UNCHANGED: typeof CHANGED = [];

export interface EntityDescriptionProps {
  /** HTML as the openBIS ELN stores it, or plain text. */
  description?: string;
  /** Id of the heading above, which names the text. */
  labelledBy: string;
  /** Keeps unsaved changes in the browser under this key (`toDraftKey`). */
  draftKey?: string;
}

/**
 * The description of a space or project: formatted text for reading, the rich
 * text editor in edit mode. A part of the edit mode of the page.
 *
 * Unsaved changes are kept in the browser, and a value that changed in openBIS
 * in the meantime is shown next to them, as in
 * [Properties/Form/EntityPropertyFields](?path=/docs/properties-form-entitypropertyfields--docs),
 * whose state it shares.
 */
export function EntityDescription({
  description,
  labelledBy,
  draftKey,
}: EntityDescriptionProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const properties = useMemo(
    () => ({ [CODE]: description ?? null }),
    [description],
  );
  const edit = useEntityEdit();
  const form = usePropertyForm({
    assignments: ASSIGNMENTS,
    properties,
    draftKey,
    frozen: edit.frozen,
  });
  const { foundDraft } = form;
  const { focusForm, focusFirstError, focusField } = usePropertyFocus(rootRef);
  const { mode, saving, resume, startEditing } = edit;

  useEntityEditPart(
    {
      fields: form.changedKeys.size > 0 ? CHANGED : UNCHANGED,
      locked: foundDraft !== null,
      backup: form.draftStatus,
      loading: form.draftLoading,
    },
    {
      prepare: () => {
        const patch = form.prepare();
        return patch && toDescriptionPatch(patch);
      },
      applyResult: form.applyResult,
      discard: form.discard,
      focus: focusForm,
      focusFirstError,
      focusField,
    },
  );

  function handleRestore() {
    if (!foundDraft) return;
    form.restoreDraft(foundDraft.plan);
    startEditing();
  }

  // Coming back to the tab; Discard in the bar still drops the changes.
  const resumeDraft = useEffectEvent(handleRestore);
  const isResuming = resume && foundDraft !== null;
  useEffect(() => {
    if (isResuming) resumeDraft();
  }, [isResuming]);

  function handleDiscardFound() {
    form.discardFoundDraft();
    focusForm();
  }

  function handleUseStored() {
    form.takeStoredValue(CODE);
    focusField(FIELD_KEY);
  }

  const stored = toText(form.storedRaw[CODE]);

  return (
    <Box ref={rootRef} role="group" aria-labelledby={labelledBy} tabIndex={-1}>
      {/* Unsaved changes of an earlier visit: restore or discard them first. */}
      {foundDraft && !isResuming && (
        <Box mb="sm">
          <PropertyDraftNotice
            savedAt={foundDraft.savedAt}
            restorable={foundDraft.plan.dropped.length > 0 ? [] : [LABEL]}
            conflicts={foundDraft.plan.conflicts.map(() => LABEL)}
            dropped={foundDraft.plan.dropped}
            onRestore={handleRestore}
            onDiscard={handleDiscardFound}
          />
        </Box>
      )}
      {mode === "edit" ? (
        <Fieldset
          variant="unstyled"
          // Browsers give a fieldset a margin and let wide content stretch it.
          mx={0}
          miw={0}
          disabled={saving}
          data-property={CODE}
          data-conflict={form.hasConflict(CODE) || undefined}
        >
          <RichTextInput
            objectForm={ObjectLinkForm}
            id={id}
            label={LABEL}
            labelledBy={labelledBy}
            // The only field, so *Edit* leads straight into it.
            autoFocus
            value={toText(form.values[FIELD_KEY])}
            onChange={(next) => form.setValue(FIELD_KEY, next)}
          />
          {/* The value someone else saved in the meantime. */}
          {form.hasConflict(CODE) && (
            <PropertyChangeNote
              label={LABEL}
              storedText={toPlainText(stored) || null}
              conflict
              onUseStored={handleUseStored}
            />
          )}
        </Fieldset>
      ) : stored !== "" ? (
        <RichTextView value={stored} />
      ) : (
        <Text size="sm" c="dimmed">
          No description
        </Text>
      )}
    </Box>
  );
}

/** `""` for a value that is not set. */
function toText(value: unknown): string {
  return typeof value === "string" ? value : "";
}
