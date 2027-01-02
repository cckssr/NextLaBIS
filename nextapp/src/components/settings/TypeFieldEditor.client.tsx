"use client";

import {
  Button,
  Group,
  ScrollArea,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
  VisuallyHidden,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { PropertyFormPreview } from "@/components/properties/form/PropertyFormPreview.client";
import { EntityEditBar } from "@/components/shared/EntityEdit/EntityEditBar.client";
import { EntityLeaveGuard } from "@/components/shared/EntityEdit/EntityLeaveGuard.client";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import {
  changeField,
  dissolveSection,
  dropField,
  findFieldChanges,
  getFieldWarning,
  getSectionError,
  moveField,
  newSectionTitle,
  stepField,
  stepSection,
  toEditedAssignments,
  toEditedSections,
  UNTITLED,
  type EditedSection,
} from "@/lib/masterdata/fieldEditor";
import {
  canBeMandatory,
  FILES_TYPE_NOTE,
  isFilesType,
} from "@/lib/masterdata/internalTypes";
import { getPatternError } from "@/lib/masterdata/patternHelp";
import { afterPointerPress } from "@/components/properties/base/afterPointerPress";
import type {
  EntityTypeDetails,
  PropertyTypeSummary,
} from "@/lib/masterdata/model";
import { toPropertyTypeSummary } from "@/lib/masterdata/propertyUsage";
import {
  NO_ANSWERS,
  toTypeFields,
  type SaveTypeFields,
  type TypeFieldAnswers,
  type TypeFieldQuestions,
} from "@/lib/masterdata/typeFields";
import { typeHref } from "@/lib/masterdata/typeHref";
import {
  requestPropertyType,
  requestTypeFields,
  type LoadPropertyType,
} from "@/lib/masterdata/typeRequests";
import type { SearchObjects } from "@/lib/objects/model";
import { formatCount } from "@/lib/utils/pluralize";
import { AddPropertyButton } from "./AddPropertyButton.client";
import {
  NewPropertyTypeDialog,
  type NewPropertyTypeDialogProps,
} from "./NewPropertyTypeDialog.client";
import { SettingHint } from "./SettingHint.client";
import { TypeFieldQuestionsDialog } from "./TypeFieldQuestionsDialog.client";
import { TypeFieldRow } from "./TypeFieldRow.client";
import { TypeFieldSectionHeader } from "./TypeFieldSectionHeader.client";
import classes from "./rowDrag.module.css";
import { getDropSide, useRowDrag } from "./useRowDrag";

const UNDO_TIME_MS = 10_000;

/** Codes of properties have no colon. */
const SECTION_KEY = "section:";
const sectionKey = (id: string) => SECTION_KEY + id;

const nameOf = ({ id, title }: EditedSection) =>
  id === UNTITLED
    ? "the properties without a section"
    : title.trim() || "the section";

export interface TypeFieldEditorProps {
  type: EntityTypeDetails;
  /** All property types of the server. */
  propertyTypes: readonly PropertyTypeSummary[];
  /** Whether the server can check values (openBIS 7). */
  canLimitValues: boolean;
  /** By default the server saves. */
  onSave?: SaveTypeFields;
  /** By default the server loads it. */
  onLoadPropertyType?: LoadPropertyType;
  /** What a new property type can be; by default the server loads it. */
  onLoadChoices?: NewPropertyTypeDialogProps["onLoadChoices"];
  /** By default the server creates it. */
  onCreatePropertyType?: NewPropertyTypeDialogProps["onCreate"];
  /** Finds objects in the preview; by default the server does. */
  onSearchObjects?: SearchObjects;
}

/**
 * The properties of a type with their order, sections, and settings. Nothing
 * is saved before the button at the bottom; the preview shows the new form.
 * openBIS cannot undo the removal of a property, so that is the one change
 * that asks first, if there are values.
 */
export function TypeFieldEditor({
  type,
  propertyTypes,
  canLimitValues,
  onSave = requestTypeFields,
  onLoadPropertyType = requestPropertyType,
  onLoadChoices,
  onCreatePropertyType,
  onSearchObjects,
}: TypeFieldEditorProps) {
  const { kind, code: typeCode, assignments } = type;
  const isReadOnly = isFilesType(type);
  const router = useRouter();
  const [sections, setSections] = useState(() => toEditedSections(assignments));
  const [tab, setTab] = useState<string | null>("fields");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ text: string; code?: string } | null>(
    null,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /** Errors of patterns and names show only once the user wanted to save. */
  const [showsAllErrors, setShowsAllErrors] = useState(false);
  const [leftPatterns, setLeftPatterns] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [asked, setAsked] = useState<{
    questions: TypeFieldQuestions;
    answers: TypeFieldAnswers;
  } | null>(null);
  /** Created from here, so the list of the page does not have them. */
  const [created, setCreated] = useState<PropertyTypeSummary[]>([]);
  /** Section that gets the property type of the open form. */
  const [creatingIn, setCreatingIn] = useState<string | null>(null);
  const [loadingIn, setLoadingIn] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  /** Selector of what gets the focus after the next change. */
  const focusNext = useRef<string | null>(null);

  const stored = useMemo(
    () => new Map(assignments.map((a) => [a.propertyType.code, a])),
    [assignments],
  );
  const edited = useMemo(() => toEditedAssignments(sections), [sections]);
  const changes = useMemo(
    () => findFieldChanges(assignments, sections),
    [assignments, sections],
  );
  const addable = useMemo(() => {
    const used = new Set(
      sections.flatMap(({ fields }) =>
        fields.map(({ assignment }) => assignment.propertyType.code),
      ),
    );
    return [...propertyTypes, ...created].filter(({ code }) => !used.has(code));
  }, [propertyTypes, created, sections]);

  const { draggedId, place, dragHandlers } = useRowDrag(
    (code, { sectionId, besideId, isBelow }) => {
      const codes = (sections.find(({ id }) => id === sectionId)?.fields ?? [])
        .map(({ assignment }) => assignment.propertyType.code)
        .filter((other) => other !== code);
      const index =
        besideId === undefined ? 0 : codes.indexOf(besideId) + Number(isBelow);
      setSections(moveField(sections, code, sectionId, index));
    },
    (code, sectionId) => {
      const own = sections.find(({ fields }) =>
        fields.some(({ assignment }) => assignment.propertyType.code === code),
      );
      const isLocked = own?.fields.find(
        ({ assignment }) => assignment.propertyType.code === code,
      )?.assignment.managedInternally;
      return !isLocked || own?.id === sectionId;
    },
  );

  // A moved row is another element, so the browser drops its focus.
  useEffect(() => {
    if (!focusNext.current) return;
    const target = tableRef.current?.querySelector<HTMLElement>(
      focusNext.current,
    );
    focusNext.current = null;
    target?.focus();
    if (target instanceof HTMLInputElement) target.select();
  });

  const sectionErrors = new Map(
    sections.map((section) => [section.id, getSectionError(sections, section)]),
  );
  const patternErrors = new Map(
    sections.flatMap(({ fields }) =>
      fields.map(
        ({ assignment, isRemoved }) =>
          [
            assignment.propertyType.code,
            isRemoved
              ? null
              : getPatternError(
                  assignment,
                  stored.get(assignment.propertyType.code),
                ),
          ] as const,
      ),
    ),
  );

  // Only once the user has left the input, or has tried to save.
  const shownPatternErrors = new Map(
    [...patternErrors].filter(
      ([code, text]) =>
        text !== null && (showsAllErrors || leftPatterns.has(code)),
    ),
  );

  const changed = new Map(changes.map(({ code, label }) => [code, label]));
  const barFields = [
    ...sections
      .filter(({ id }) => sectionErrors.get(id))
      .map((section) => ({
        key: sectionKey(section.id),
        label: nameOf(section),
        changed: false,
        hasError: true,
      })),
    ...sections.flatMap(({ fields }) =>
      fields.flatMap(({ assignment: { propertyType } }) => {
        const { code, label } = propertyType;
        const hasError = code in fieldErrors || shownPatternErrors.has(code);
        return changed.has(code) || hasError
          ? [{ key: code, label, changed: changed.has(code), hasError }]
          : [];
      }),
    ),
  ];

  function handleShowField(key: string) {
    setTab("fields");
    const selector = key.startsWith(SECTION_KEY)
      ? `[data-section-name="${CSS.escape(key.slice(SECTION_KEY.length))}"]`
      : `[data-field="${CSS.escape(key)}"] :is(input[data-error], [data-handle])`;
    // After the tab has opened.
    setTimeout(() => {
      const target =
        tableRef.current?.querySelector<HTMLElement>(selector) ??
        // A property that can only be removed has no handle.
        tableRef.current?.querySelector<HTMLElement>(
          `[data-field="${CSS.escape(key)}"] button`,
        );
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center" });
    });
  }

  function change(
    code: string,
    next: (now: EditedSection[]) => EditedSection[],
  ) {
    setSections(next);
    if (code in fieldErrors)
      setFieldErrors(
        Object.fromEntries(
          Object.entries(fieldErrors).filter(([other]) => other !== code),
        ),
      );
  }

  function handleStep(code: string, label: string, step: -1 | 1) {
    const next = stepField(sections, code, step);
    const section = next.find(({ fields }) =>
      fields.some(({ assignment }) => assignment.propertyType.code === code),
    );
    if (!section) return;
    const place =
      section.fields.findIndex(
        ({ assignment }) => assignment.propertyType.code === code,
      ) + 1;
    setSections(next);
    setAnnouncement(
      `${label} is number ${place} of ${section.fields.length} in ${nameOf(section)}`,
    );
    focusNext.current = `[data-handle="${CSS.escape(code)}"]`;
  }

  async function handleAdd(sectionId: string, code: string) {
    setLoadingIn(sectionId);
    setError(null);
    try {
      const propertyType = await onLoadPropertyType(code);
      if (!propertyType) throw new Error(`No property type ${code}`);
      if (!propertyTypes.some((known) => known.code === code))
        setCreated((now) => [
          ...now.filter((known) => known.code !== code),
          toPropertyTypeSummary(propertyType, 0),
        ]);
      setSections((now) =>
        now.map((section) =>
          section.id === sectionId
            ? {
                ...section,
                fields: [
                  ...section.fields,
                  {
                    isRemoved: false,
                    assignment: {
                      propertyType,
                      mandatory: false,
                      showInEditView: true,
                      ordinal: 0,
                    },
                  },
                ],
              }
            : section,
        ),
      );
      focusNext.current = `[data-handle="${CSS.escape(code)}"]`;
    } catch {
      notifications.show({
        color: "danger",
        message: `The server could not load ${code}. Try again.`,
      });
    } finally {
      setLoadingIn(null);
    }
  }

  function handleAddSection() {
    const id = `new-${crypto.randomUUID()}`;
    setSections([
      ...sections,
      { id, title: newSectionTitle(sections), fields: [] },
    ]);
    focusNext.current = `[data-section-name="${id}"]`;
  }

  function handleDiscard() {
    if (changes.length === 0) {
      router.push(typeHref(kind, typeCode));
      return;
    }
    const before = sections;
    setSections(toEditedSections(assignments));
    setFieldErrors({});
    setError(null);
    setShowsAllErrors(false);
    setLeftPatterns(new Set());
    const undoId = `discarded-${typeCode}`;
    notifications.show({
      id: undoId,
      color: "warning",
      autoClose: UNDO_TIME_MS,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">
            {formatCount(changes.length, "change")} discarded
          </Text>
          <Button
            size="compact-sm"
            variant="default"
            onClick={() => {
              notifications.hide(undoId);
              setSections(before);
            }}
          >
            Undo
          </Button>
        </Group>
      ),
    });
  }

  async function save(answers: TypeFieldAnswers) {
    setAsked(null);
    setError(null);
    setFieldErrors({});
    const wrongSection = sections.find(({ id }) => sectionErrors.get(id));
    const wrongPattern = [...patternErrors].find(([, text]) => text !== null);
    if (wrongSection || wrongPattern) {
      setShowsAllErrors(true);
      handleShowField(
        wrongSection ? sectionKey(wrongSection.id) : (wrongPattern?.[0] ?? ""),
      );
      return;
    }
    setSaving(true);
    try {
      const result = await onSave(kind, typeCode, {
        base: toTypeFields(assignments),
        fields: toTypeFields(edited),
        answers,
      });
      if (result.ok) {
        notifications.show({
          icon: <IconCheck size={18} aria-hidden />,
          color: "success",
          message: `Properties of ${typeCode} saved`,
        });
        // Stays busy until the page of the type is there.
        router.push(typeHref(kind, typeCode));
        return;
      }
      if (result.questions) setAsked({ questions: result.questions, answers });
      const errors = result.fieldErrors ?? {};
      setFieldErrors(errors);
      const unknown = Object.entries(errors)
        .filter(([code]) => !patternErrors.has(code))
        .map(([code, text]) => `${code}: ${text}`);
      const text = [result.formError, ...unknown].filter(Boolean).join("\n");
      if (text) setError({ text, code: result.errorCode });
    } catch {
      setError({
        text: "The server did not answer. Load the page again to see whether the changes were saved.",
      });
    }
    setSaving(false);
  }

  const columnCount = canLimitValues ? 7 : 5;
  return (
    <Stack gap="md">
      {/* What is edited. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
          Edit properties of {typeCode}
        </Title>
        {!isReadOnly && (
          <Button
            variant="default"
            leftSection={<IconPlus size={16} aria-hidden />}
            onClick={handleAddSection}
            disabled={tab !== "fields"}
          >
            Add section
          </Button>
        )}
      </Group>
      {/* Why properties can only be removed. */}
      {isReadOnly && (
        <Text size="sm">{FILES_TYPE_NOTE} Existing ones can be removed.</Text>
      )}
      {/* The list of fields, or the form they make. */}
      <Tabs value={tab} onChange={setTab} keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="fields">Properties ({edited.length})</Tabs.Tab>
          <Tabs.Tab value="preview">Preview</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="fields" pt="sm">
          <ScrollArea viewportRef={tableRef} className={classes.scrollArea}>
            <Table miw={canLimitValues ? 820 : 620} {...dragHandlers}>
              {/* Names of the settings. */}
              <Table.Thead>
                <Table.Tr>
                  <Table.Th colSpan={2}>Property</Table.Th>
                  <Table.Th w={120}>
                    <Group gap={4} wrap="nowrap">
                      Mandatory
                      <SettingHint label="Mandatory">
                        Nobody can save an entity without a value. If there are
                        entities without one, you are asked for a value for them
                        when you save.
                        {type.isInternal &&
                          canLimitValues &&
                          " This type belongs to openBIS, which does not let a property become mandatory in it."}
                      </SettingHint>
                    </Group>
                  </Table.Th>
                  {canLimitValues && (
                    <>
                      <Table.Th w={100}>
                        <Group gap={4} wrap="nowrap">
                          Unique
                          <SettingHint label="Unique">
                            No two entities of this type can have the same
                            value. This can change only while no entity has a
                            value.
                          </SettingHint>
                        </Group>
                      </Table.Th>
                      <Table.Th w={210}>
                        <Group gap={4} wrap="nowrap">
                          Allowed values
                          <SettingHint label="Allowed values">
                            Limits what users can enter: a pattern for the form
                            of a text, ranges for numbers, or a list of values.
                            Not possible for Boolean, vocabulary, object, array,
                            JSON, and XML properties.
                          </SettingHint>
                        </Group>
                      </Table.Th>
                    </>
                  )}
                  <Table.Th w={130}>
                    <Group gap={4} wrap="nowrap">
                      In edit form
                      <SettingHint label="In edit form">
                        Without it, users see the value but cannot enter it.
                        Imports and scripts can still set it.
                      </SettingHint>
                    </Group>
                  </Table.Th>
                  <Table.Th w={36} ps={0}>
                    <VisuallyHidden>Actions</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              {/* Each section with its properties, in the order of the form. */}
              {sections.map((section) => (
                <Table.Tbody key={section.id} data-section={section.id}>
                  <TypeFieldSectionHeader
                    section={section}
                    name={nameOf(section)}
                    error={sectionErrors.get(section.id) ?? null}
                    isDropPlace={
                      place?.sectionId === section.id &&
                      place.besideId === undefined
                    }
                    columnCount={columnCount}
                    isReadOnly={isReadOnly}
                    onRename={(title) =>
                      setSections((now) =>
                        now.map((s) =>
                          s.id === section.id ? { ...s, title } : s,
                        ),
                      )
                    }
                    onStep={(step) =>
                      setSections((now) => stepSection(now, section.id, step))
                    }
                    onDissolve={() =>
                      setSections((now) => dissolveSection(now, section.id))
                    }
                  >
                    {!isReadOnly && (
                      <AddPropertyButton
                        propertyTypes={addable}
                        sectionName={nameOf(section)}
                        loading={loadingIn === section.id}
                        onAdd={(code) => handleAdd(section.id, code)}
                        onCreate={() => setCreatingIn(section.id)}
                      />
                    )}
                  </TypeFieldSectionHeader>
                  {section.fields.length === 0 && section.id !== UNTITLED && (
                    <Table.Tr>
                      <Table.Td colSpan={columnCount}>
                        <Text
                          size="sm"
                          c="dimmed"
                          className={classes.visiblePart}
                        >
                          openBIS keeps a section only with properties in it.
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  )}
                  {section.fields.map((field) => {
                    const { code, label } = field.assignment.propertyType;
                    const isNew = !stored.has(code);
                    return (
                      <TypeFieldRow
                        key={code}
                        field={field}
                        isNew={isNew}
                        canLimitValues={canLimitValues}
                        canBeMandatory={canBeMandatory(
                          type,
                          stored.get(code),
                          canLimitValues,
                        )}
                        isReadOnly={isReadOnly}
                        error={fieldErrors[code]}
                        warning={
                          getFieldWarning(
                            field.assignment,
                            stored.get(code),
                            type.entityCount,
                          ) ?? undefined
                        }
                        patternError={shownPatternErrors.get(code) ?? undefined}
                        onPatternLeave={() =>
                          // The error moves the rows below.
                          afterPointerPress(() =>
                            setLeftPatterns((now) => new Set(now).add(code)),
                          )
                        }
                        isDragged={draggedId === code}
                        drop={getDropSide(place, code)}
                        targets={sections
                          .filter(({ id }) => id !== section.id)
                          .map((s) => ({
                            id: s.id,
                            name:
                              s.id === UNTITLED
                                ? "Without a section"
                                : nameOf(s),
                          }))}
                        onChange={(settings) =>
                          change(code, (now) =>
                            changeField(now, code, (f) => ({
                              ...f,
                              assignment: { ...f.assignment, ...settings },
                            })),
                          )
                        }
                        onStep={(step) => handleStep(code, label, step)}
                        onMoveTo={(id) =>
                          setSections((now) =>
                            moveField(
                              now,
                              code,
                              id,
                              now.find((s) => s.id === id)?.fields.length ?? 0,
                            ),
                          )
                        }
                        onRemove={() =>
                          change(code, (now) =>
                            isNew
                              ? dropField(now, code)
                              : changeField(now, code, (f) => ({
                                  ...f,
                                  isRemoved: true,
                                })),
                          )
                        }
                        onRestore={() =>
                          change(code, (now) =>
                            changeField(now, code, (f) => ({
                              ...f,
                              isRemoved: false,
                            })),
                          )
                        }
                      />
                    );
                  })}
                </Table.Tbody>
              ))}
            </Table>
          </ScrollArea>
          {/* Where a property is after the arrow keys have moved it. */}
          <VisuallyHidden role="status">{announcement}</VisuallyHidden>
        </Tabs.Panel>
        <Tabs.Panel value="preview" pt="sm">
          <Stack gap="md">
            {/* Level above the sections of the form. */}
            <VisuallyHidden component="h2">Preview of the form</VisuallyHidden>
            <Text size="sm" c="dimmed">
              The form for a new {ENTITY_KIND_LABELS[kind].toLowerCase()} with
              your changes. Nothing entered here is saved.
            </Text>
            <PropertyFormPreview
              assignments={edited}
              onSearchObjects={onSearchObjects}
            />
          </Stack>
        </Tabs.Panel>
      </Tabs>
      {/* A property type that is missing; it stays without this type, too. */}
      <NewPropertyTypeDialog
        opened={creatingIn !== null}
        onClose={() => setCreatingIn(null)}
        onLoadChoices={onLoadChoices}
        onCreate={onCreatePropertyType}
        onCreated={(code) => {
          if (creatingIn !== null) void handleAdd(creatingIn, code);
          setCreatingIn(null);
          notifications.show({
            icon: <IconCheck size={18} aria-hidden />,
            color: "success",
            message: `Property type ${code} created`,
          });
        }}
      />
      {/* Changes, errors, Discard, and Save. */}
      <EntityEditBar
        fields={barFields}
        backup="none"
        error={error?.text ?? null}
        errorCode={error?.code}
        saving={saving}
        locked={false}
        isNew={false}
        onDiscard={handleDiscard}
        onSave={() => save(NO_ANSWERS)}
        onShowField={handleShowField}
      />
      {/* What the change means for entities that exist. */}
      {asked && (
        <TypeFieldQuestionsDialog
          kind={kind}
          questions={asked.questions}
          assignments={[
            ...edited,
            ...assignments.filter(
              ({ propertyType }) =>
                !edited.some((a) => a.propertyType.code === propertyType.code),
            ),
          ]}
          onSearchObjects={onSearchObjects}
          onCancel={() => setAsked(null)}
          onAnswer={({ initialValues, deleteValuesOf, ignoresTrash }) =>
            save({
              initialValues: {
                ...asked.answers.initialValues,
                ...initialValues,
              },
              deleteValuesOf: [
                ...asked.answers.deleteValuesOf,
                ...deleteValuesOf,
              ],
              ignoresTrash: asked.answers.ignoresTrash || ignoresTrash,
            })
          }
        />
      )}
      {/* Question before leaving the page with unsaved changes. */}
      <EntityLeaveGuard
        changeCount={saving ? 0 : changes.length}
        backup="none"
      />
    </Stack>
  );
}
