"use client";

import { Stack, Textarea, TextInput } from "@mantine/core";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import {
  checkVocabulary,
  cleanVocabulary,
  EMPTY_VOCABULARY,
  type VocabularySettings,
} from "@/lib/masterdata/vocabulary";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface VocabularyFormProps {
  /** The settings it has now; without them, the form creates one. */
  stored?: VocabularySettings;
  onSubmit: (settings: VocabularySettings) => Promise<TypeChangeResult>;
  onDone: (code: string) => void;
  onCancel: () => void;
}

/** Creates a vocabulary, or changes what it has besides its terms. */
export function VocabularyForm({
  stored,
  onSubmit,
  onDone,
  onCancel,
}: VocabularyFormProps) {
  const isNew = stored === undefined;
  const initial = stored ?? EMPTY_VOCABULARY;
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial,
    check: checkVocabulary,
    onSubmit: (settings) => onSubmit(cleanVocabulary(settings)),
    onDone,
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <Stack>
        {/* What the vocabulary is. */}
        <TextInput
          label="Code"
          description={
            isNew
              ? "For programs; it cannot be changed later"
              : "Cannot be changed"
          }
          withAsterisk={isNew}
          aria-required={isNew}
          data-autofocus={isNew || undefined}
          autoComplete="off"
          spellCheck={false}
          {...field("code")}
          disabled={!isNew || sending}
          value={values.code}
          onChange={(event) =>
            set({ code: event.currentTarget.value.toUpperCase() })
          }
        />
        <Textarea
          label="Description"
          autosize
          minRows={2}
          maxRows={8}
          {...field("description")}
          value={values.description}
          onChange={(event) => set({ description: event.currentTarget.value })}
        />
        {/* Website that explains the terms. */}
        <TextInput
          label="Address of a term"
          description="Website with more about a term, e.g. https://example.org/${term}"
          autoComplete="off"
          spellCheck={false}
          {...field("urlTemplate")}
          value={values.urlTemplate}
          onChange={(event) => set({ urlTemplate: event.currentTarget.value })}
        />
        <SettingsFormFooter
          action={isNew ? "Create and add terms" : "Save"}
          sending={sending}
          disabled={
            !isNew &&
            values.description.trim() === initial.description &&
            values.urlTemplate.trim() === initial.urlTemplate
          }
          failure={failure}
          onCancel={onCancel}
        />
      </Stack>
    </form>
  );
}
