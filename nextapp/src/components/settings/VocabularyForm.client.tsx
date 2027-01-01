"use client";

import { Stack, Textarea, TextInput } from "@mantine/core";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import {
  checkVocabulary,
  cleanVocabulary,
  EMPTY_VOCABULARY,
  findTermErrors,
  parseTermRows,
  toTerm,
  type TermSettings,
  type VocabularySettings,
} from "@/lib/masterdata/vocabulary";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface VocabularyFormProps {
  /** The settings it has now; without them, the form creates one. */
  stored?: VocabularySettings;
  /** Asks for the terms, too, where no editor for them opens next. */
  withTerms?: boolean;
  onSubmit: (
    settings: VocabularySettings,
    terms: TermSettings[],
  ) => Promise<TypeChangeResult>;
  onDone: (code: string) => void;
  onCancel: () => void;
}

/** The first thing that is wrong with the terms. */
function findTermsError(terms: readonly TermSettings[]): string | undefined {
  const errors = findTermErrors(terms);
  const index = errors.findIndex(({ code, label }) => code ?? label);
  if (index === -1) return undefined;
  const { code, label } = errors[index];
  return `Row ${index + 1}, ${terms[index].code || "no code"}: ${code ?? label}`;
}

const toTerms = (text: string) => parseTermRows(text).map(toTerm);

/** Creates a vocabulary, or changes what it has besides its terms. */
export function VocabularyForm({
  stored,
  withTerms = false,
  onSubmit,
  onDone,
  onCancel,
}: VocabularyFormProps) {
  const isNew = stored === undefined;
  const initial = stored ?? EMPTY_VOCABULARY;
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: { ...initial, terms: "" },
    check: ({ terms, ...settings }) => {
      const error = findTermsError(toTerms(terms));
      return { ...checkVocabulary(settings), ...(error && { terms: error }) };
    },
    onSubmit: ({ terms, ...settings }) =>
      onSubmit(cleanVocabulary(settings), toTerms(terms)),
    onDone,
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // The dialog can belong to another form.
        event.stopPropagation();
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
        {/* What to choose from. */}
        {withTerms && (
          <Textarea
            label="Terms"
            description="One in each line, or the columns code, label, and description of a spreadsheet"
            placeholder={"Hexane\nToluene"}
            autosize
            minRows={4}
            maxRows={12}
            spellCheck={false}
            {...field("terms")}
            value={values.terms}
            onChange={(event) => set({ terms: event.currentTarget.value })}
          />
        )}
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
          action={
            !isNew
              ? "Save"
              : withTerms
                ? "Create vocabulary"
                : "Create and add terms"
          }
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
