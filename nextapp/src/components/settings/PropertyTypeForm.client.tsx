"use client";

import {
  Button,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";

import {
  canHaveSeveralValues,
  checkPropertyType,
  cleanPropertyType,
  DATA_TYPE_HINTS,
  EMPTY_PROPERTY_TYPE,
  findChanges,
  getNextDataTypes,
  suggestCode,
  WIDGETS,
  type PropertyTypeSettings,
  type TypeChangeResult,
  type TypeChoice,
  type TypeChoices,
} from "@/lib/masterdata/typeSettings";
import type { PropertyDataType } from "@/lib/properties/model";
import { requestNewVocabulary } from "@/lib/masterdata/typeRequests";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { VocabularyDialog } from "./VocabularyDialog.client";
import { useSettingsForm } from "./useSettingsForm";

export interface PropertyTypeFormProps {
  /** The settings it has now; without them, the form creates one. */
  stored?: PropertyTypeSettings;
  /** How many types have it, and so change with it. @default 0 */
  usageCount?: number;
  choices: TypeChoices;
  /** Gets all settings of a new one, otherwise only what changed. */
  onSubmit: (
    settings: PropertyTypeSettings,
    changes: Partial<PropertyTypeSettings>,
  ) => Promise<TypeChangeResult>;
  /** By default the server creates it. */
  onCreateVocabulary?: typeof requestNewVocabulary;
  onDone: (code: string) => void;
  onCancel: () => void;
}

const toOptions = (choices: readonly TypeChoice[]) =>
  choices.map(({ code, description }) => ({
    value: code,
    label: description ? `${code} – ${description}` : code,
  }));

/** What changes for values that exist, or `null`. */
function getConversionNote(
  before: PropertyDataType,
  after: PropertyDataType,
): string | null {
  if (before === after) return null;
  if (before === "TIMESTAMP" && after === "DATE")
    return "Values lose their time. This cannot be undone.";
  return before === "OBJECT"
    ? "Of each object, only its permanent ID stays, without a link. There is no way back."
    : "Values stay, but there is no way back to the old data type.";
}

/**
 * Creates or changes a property type. openBIS never changes the code, the
 * vocabulary, the object type, or the number of values, so these are fixed
 * once it exists.
 */
export function PropertyTypeForm({
  stored,
  usageCount = 0,
  choices,
  onSubmit,
  onCreateVocabulary = requestNewVocabulary,
  onDone,
  onCancel,
}: PropertyTypeFormProps) {
  const isNew = stored === undefined;
  const initial = stored ?? EMPTY_PROPERTY_TYPE;
  const getChanges = (settings: PropertyTypeSettings) =>
    findChanges(
      cleanPropertyType(initial, stored),
      cleanPropertyType(settings, stored),
    );
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial,
    check: (settings) => checkPropertyType(settings, isNew),
    onSubmit: (settings) =>
      onSubmit(cleanPropertyType(settings, stored), getChanges(settings)),
    onDone,
  });
  /** The code follows the label until the user writes one. */
  const [hasOwnCode, setHasOwnCode] = useState(!isNew);
  const [createdVocabularies, setCreatedVocabularies] = useState<TypeChoice[]>(
    [],
  );
  const [isCreatingVocabulary, setIsCreatingVocabulary] = useState(false);

  const { dataType } = values;
  const dataTypes = isNew ? choices.dataTypes : getNextDataTypes(initial);
  const note = isNew ? null : getConversionNote(initial.dataType, dataType);
  const widgets = WIDGETS[dataType];
  const hasKnownWidget = widgets?.some(({ value }) => value === values.widget);

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          // The form can be in a dialog of a page with a form of its own.
          event.stopPropagation();
          void submit();
        }}
        noValidate
      >
        <Stack>
          {usageCount > 1 && (
            <Text size="sm" c="dimmed">
              A change applies to all {usageCount} types that have this
              property.
            </Text>
          )}
          {/* What users read at the field. */}
          <TextInput
            label="Label"
            description="Name of the field, with the unit if there is one"
            withAsterisk
            aria-required
            data-autofocus
            autoComplete="off"
            {...field("label")}
            value={values.label}
            onChange={({ currentTarget: { value } }) =>
              set({
                label: value,
                ...(!hasOwnCode && { code: suggestCode(value) }),
              })
            }
          />
          <TextInput
            label="Code"
            description={
              isNew
                ? "For programs and imports; it cannot be changed later"
                : "Cannot be changed"
            }
            withAsterisk={isNew}
            aria-required={isNew}
            autoComplete="off"
            spellCheck={false}
            {...field("code")}
            disabled={!isNew || sending}
            value={values.code}
            onChange={({ currentTarget: { value } }) => {
              setHasOwnCode(value !== "");
              set({ code: value.toUpperCase() });
            }}
          />
          <Textarea
            label="Description"
            description="Help that users can open at the field"
            withAsterisk
            aria-required
            autosize
            minRows={2}
            maxRows={8}
            {...field("description")}
            value={values.description}
            onChange={(event) =>
              set({ description: event.currentTarget.value })
            }
          />
          {/* What kind of value it has. */}
          <Select
            label="Data type"
            withAsterisk
            allowDeselect={false}
            searchable={isNew}
            {...field("dataType")}
            disabled={dataTypes.length === 1 || sending}
            description={DATA_TYPE_HINTS[dataType]}
            data={dataTypes}
            value={dataType}
            onChange={(value) =>
              set({
                dataType: value as PropertyDataType,
                widget: value === initial.dataType ? initial.widget : "",
              })
            }
            renderOption={({ option }) => (
              <Stack gap={0}>
                <Text size="sm">{option.label}</Text>
                <Text size="xs" c="dimmed">
                  {DATA_TYPE_HINTS[option.value as PropertyDataType]}
                </Text>
              </Stack>
            )}
          />
          {note && (
            <Text size="sm" c="warning">
              {note}
            </Text>
          )}
          {/* What only some data types have. */}
          {dataType === "CONTROLLEDVOCABULARY" && (
            <Select
              label="Vocabulary"
              description={
                isNew ? "The terms to choose from" : "Cannot be changed"
              }
              withAsterisk={isNew}
              aria-required={isNew}
              searchable
              nothingFoundMessage="No vocabulary matches"
              {...field("vocabularyCode")}
              disabled={!isNew || sending}
              data={toOptions([
                ...createdVocabularies,
                ...choices.vocabularies,
              ])}
              value={values.vocabularyCode}
              onChange={(vocabularyCode) => set({ vocabularyCode })}
            />
          )}
          {dataType === "CONTROLLEDVOCABULARY" && isNew && (
            <Button
              variant="default"
              size="compact-sm"
              style={{ alignSelf: "flex-start" }}
              leftSection={<IconPlus size={14} aria-hidden />}
              disabled={sending}
              onClick={() => setIsCreatingVocabulary(true)}
            >
              New vocabulary
            </Button>
          )}
          {dataType === "OBJECT" && (
            <Select
              label="Object type"
              description={
                isNew
                  ? "Only objects of this type can be chosen"
                  : "Cannot be changed"
              }
              placeholder="Any type"
              searchable
              clearable
              nothingFoundMessage="No object type matches"
              {...field("objectTypeCode")}
              disabled={!isNew || sending}
              data={toOptions(choices.objectTypes)}
              value={values.objectTypeCode}
              onChange={(objectTypeCode) => set({ objectTypeCode })}
            />
          )}
          {widgets && (
            <Select
              label="Shown as"
              description={
                dataType === "XML"
                  ? "A spreadsheet is a table that users fill in like in Excel"
                  : "Formatted text can have headings, lists, tables, and images"
              }
              allowDeselect={false}
              {...field("widget")}
              // Another program can have set something that nobody here knows.
              data={
                hasKnownWidget
                  ? widgets
                  : [...widgets, { value: values.widget, label: values.widget }]
              }
              value={values.widget}
              onChange={(widget) => set({ widget: widget ?? "" })}
            />
          )}
          {dataType === "XML" && (
            <Textarea
              label="XML schema"
              description="openBIS refuses values that do not follow it"
              autosize
              minRows={2}
              maxRows={10}
              spellCheck={false}
              styles={{ input: { fontFamily: "monospace" } }}
              {...field("schema")}
              value={values.schema}
              onChange={(event) => set({ schema: event.currentTarget.value })}
            />
          )}
          {choices.canBeMultiValue && canHaveSeveralValues(dataType) && (
            <Switch
              label="Several values"
              description={
                isNew
                  ? "A field can hold a list; cannot be changed later"
                  : "Cannot be changed"
              }
              disabled={!isNew || sending}
              checked={values.multiValue}
              onChange={(event) =>
                set({ multiValue: event.currentTarget.checked })
              }
            />
          )}
          <SettingsFormFooter
            action={isNew ? "Create property type" : "Save"}
            sending={sending}
            disabled={!isNew && Object.keys(getChanges(values)).length === 0}
            failure={failure}
            onCancel={onCancel}
          />
        </Stack>
      </form>
      {/* A missing vocabulary with its terms; it is the chosen one then. */}
      <VocabularyDialog
        withTerms
        opened={isCreatingVocabulary}
        onClose={() => setIsCreatingVocabulary(false)}
        onSubmit={onCreateVocabulary}
        onDone={(vocabularyCode) => {
          setCreatedVocabularies((now) => [{ code: vocabularyCode }, ...now]);
          set({ vocabularyCode });
          setIsCreatingVocabulary(false);
        }}
      />
    </>
  );
}
