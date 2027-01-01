"use client";

import {
  Button,
  Group,
  ScrollArea,
  Stack,
  Table,
  Text,
  Title,
  VisuallyHidden,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { EntityEditBar } from "@/components/shared/EntityEdit/EntityEditBar.client";
import { EntityLeaveGuard } from "@/components/shared/EntityEdit/EntityLeaveGuard.client";
import { vocabularyHref } from "@/lib/masterdata/typeHref";
import { requestTerms } from "@/lib/masterdata/typeRequests";
import {
  areSameTerms,
  findTermErrors,
  parseTermRows,
  planTermMoves,
  toTermSettings,
  type SaveTerms,
  type TermSettings,
  type VocabularyDetails,
} from "@/lib/masterdata/vocabulary";
import { formatCount } from "@/lib/utils/pluralize";
import { ReplaceTermsDialog } from "./ReplaceTermsDialog.client";
import { TermRow, type EditedTerm } from "./TermRow.client";
import { getDropSide, useRowDrag } from "./useRowDrag";

const UNDO_TIME_MS = 10_000;

const toEdited = (terms: VocabularyDetails["terms"]): EditedTerm[] =>
  terms.map((term) => ({
    ...term,
    id: term.code,
    isNew: false,
    isRemoved: false,
    wasOfficial: term.official,
  }));

/** The id has small letters, so it is never the code of a stored term. */
const toNew = (term: TermSettings): EditedTerm => ({
  ...term,
  id: `new:${crypto.randomUUID()}`,
  isNew: true,
  isRemoved: false,
  isInternal: false,
  wasOfficial: true,
});

const EMPTY_TERM: TermSettings = {
  code: "",
  label: "",
  description: "",
  official: true,
};

export interface TermEditorProps {
  vocabulary: VocabularyDetails;
  /** By default the server saves. */
  onSave?: SaveTerms;
}

/**
 * The terms of a vocabulary with their order. Nothing is saved before the
 * button at the bottom. A removed term that entities have needs a replacement,
 * which the user is asked for then.
 */
export function TermEditor({
  vocabulary,
  onSave = requestTerms,
}: TermEditorProps) {
  const { code: vocabularyCode, terms: stored } = vocabulary;
  const router = useRouter();
  const [terms, setTerms] = useState(() => toEdited(stored));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ text: string; code?: string } | null>(
    null,
  );
  const [refused, setRefused] = useState<Record<string, string>>({});
  /** An empty code shows its error only once the user wanted to save. */
  const [showsAllErrors, setShowsAllErrors] = useState(false);
  const [usedTerms, setUsedTerms] = useState<Record<string, number> | null>(
    null,
  );
  const [announcement, setAnnouncement] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  /** Selector of what gets the focus after the next change. */
  const focusNext = useRef<string | null>(null);

  const kept = terms.filter((term) => !term.isRemoved);
  const allErrors = new Map(
    findTermErrors(kept).map((errors, index) => [kept[index].id, errors]),
  );
  const errorsOf = ({ id, code }: EditedTerm) => {
    const errors = allErrors.get(id) ?? {};
    const shown = code || showsAllErrors ? errors : {};
    return refused[code] ? { ...shown, code: refused[code] } : shown;
  };
  const hasApproval = terms.some((term) => !term.wasOfficial);

  const changedIds = useMemo(() => {
    const before = new Map(stored.map((term) => [term.code, term]));
    const order = terms.filter((term) => !term.isNew).map(({ id }) => id);
    const moved = planTermMoves([...before.keys()], order);
    return new Set([
      ...moved.map(({ code }) => code),
      ...terms
        .filter((term) => {
          const old = before.get(term.id);
          return term.isRemoved || !old || !areSameTerms([old], [term]);
        })
        .map(({ id }) => id),
    ]);
  }, [stored, terms]);

  const { draggedId, place, dragHandlers } = useRowDrag(
    (id, { besideId, isBelow }) => {
      const others = terms.filter((term) => term.id !== id);
      const index =
        besideId === undefined
          ? 0
          : others.findIndex((term) => term.id === besideId) + Number(isBelow);
      moveTo(id, index);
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
    target?.scrollIntoView({ block: "nearest" });
  });

  function moveTo(id: string, index: number) {
    const term = terms.find((t) => t.id === id);
    if (term)
      setTerms(terms.filter((t) => t.id !== id).toSpliced(index, 0, term));
  }

  function handleStep(term: EditedTerm, step: -1 | 1) {
    const index = terms.indexOf(term) + step;
    if (index < 0 || index >= terms.length) return;
    moveTo(term.id, index);
    setAnnouncement(
      `${term.code} is number ${index + 1} of ${terms.length} terms`,
    );
    focusNext.current = `[data-handle="${CSS.escape(term.id)}"]`;
  }

  function change(id: string, next: Partial<EditedTerm>) {
    setTerms((now) =>
      now.map((term) => (term.id === id ? { ...term, ...next } : term)),
    );
    setRefused({});
  }

  function handleAdd() {
    const term = toNew(EMPTY_TERM);
    setTerms([...terms, term]);
    focusNext.current = `[data-field="${CSS.escape(term.id)}"] input`;
  }

  /** Puts the rows in the place of the new term they were pasted into. */
  function handlePasteRows(id: string, text: string): boolean {
    if (!/[\t\n]/.test(text.trim())) return false;
    const pasted = parseTermRows(text).map(toNew);
    if (pasted.length === 0) return false;
    setTerms(terms.flatMap((term) => (term.id === id ? pasted : [term])));
    setAnnouncement(`${formatCount(pasted.length, "term")} added`);
    focusNext.current = `[data-field="${CSS.escape(pasted.at(-1)!.id)}"] input`;
    return true;
  }

  function handleShowField(id: string) {
    const row = tableRef.current?.querySelector<HTMLElement>(
      `[data-field="${CSS.escape(id)}"]`,
    );
    const target = row?.querySelector<HTMLElement>(
      ":is(input[data-error], [data-handle])",
    );
    target?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "center" });
  }

  function handleDiscard() {
    if (changedIds.size === 0) {
      router.push(vocabularyHref(vocabularyCode));
      return;
    }
    const before = terms;
    setTerms(toEdited(stored));
    setRefused({});
    setError(null);
    setShowsAllErrors(false);
    const undoId = `discarded-${vocabularyCode}`;
    notifications.show({
      id: undoId,
      color: "warning",
      autoClose: UNDO_TIME_MS,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">
            {formatCount(changedIds.size, "change")} discarded
          </Text>
          <Button
            size="compact-sm"
            variant="default"
            onClick={() => {
              notifications.hide(undoId);
              setTerms(before);
            }}
          >
            Undo
          </Button>
        </Group>
      ),
    });
  }

  async function save(replacements: Record<string, string>) {
    setUsedTerms(null);
    setError(null);
    setRefused({});
    const wrong = kept.find(
      ({ id }) => Object.keys(allErrors.get(id) ?? {}).length > 0,
    );
    if (wrong) {
      setShowsAllErrors(true);
      // After the error is there.
      setTimeout(() => handleShowField(wrong.id));
      return;
    }
    setSaving(true);
    try {
      const result = await onSave(vocabularyCode, {
        base: stored.map(toTermSettings),
        terms: kept.map(({ code, label, description, official }) => ({
          code,
          label: label.trim(),
          description: description.trim(),
          official,
        })),
        replacements,
      });
      if (result.ok) {
        notifications.show({
          icon: <IconCheck size={18} aria-hidden />,
          color: "success",
          message: `Terms of ${vocabularyCode} saved`,
        });
        // Stays busy until the page of the vocabulary is there.
        router.push(vocabularyHref(vocabularyCode));
        return;
      }
      setUsedTerms(result.usedTerms ?? null);
      setRefused(result.fieldErrors ?? {});
      if (result.formError)
        setError({ text: result.formError, code: result.errorCode });
    } catch {
      setError({
        text: "The server did not answer. Load the page again to see whether the changes were saved.",
      });
    }
    setSaving(false);
  }

  return (
    <Stack gap="md">
      {/* What is edited. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
          Edit terms of {vocabularyCode}
        </Title>
        <Button
          variant="default"
          leftSection={<IconPlus size={16} aria-hidden />}
          onClick={handleAdd}
        >
          Add term
        </Button>
      </Group>
      <Text size="sm" c="dimmed">
        To add many terms, copy the columns code, label, and description from a
        spreadsheet and paste them into the code of a new term.
      </Text>
      {/* The terms in the order of a field. */}
      <ScrollArea viewportRef={tableRef}>
        <Table miw={680} {...dragHandlers}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th colSpan={2}>Code</Table.Th>
              <Table.Th w="28%">Label</Table.Th>
              <Table.Th w="34%">Description</Table.Th>
              {hasApproval && <Table.Th w={80}>Official</Table.Th>}
              <Table.Th w={36} ps={0}>
                <VisuallyHidden>Actions</VisuallyHidden>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody data-section="terms">
            {terms.map((term, index) => (
              <TermRow
                key={term.id}
                term={term}
                hasApproval={hasApproval}
                errors={errorsOf(term)}
                isDragged={draggedId === term.id}
                drop={getDropSide(place, term.id)}
                onChange={(next) => change(term.id, next)}
                onPasteRows={(text) => handlePasteRows(term.id, text)}
                onEnter={() => {
                  if (index === terms.length - 1 && term.code) handleAdd();
                }}
                onStep={(step) => handleStep(term, step)}
                onRemove={() =>
                  term.isNew
                    ? setTerms(terms.filter(({ id }) => id !== term.id))
                    : change(term.id, { isRemoved: true })
                }
                onRestore={() => change(term.id, { isRemoved: false })}
              />
            ))}
            {terms.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={5}>
                  <Text size="sm" c="dimmed">
                    Without terms, there is nothing to choose in a field.
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </ScrollArea>
      {/* Where a term is after the arrow keys have moved it. */}
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
      {/* Changes, errors, Discard, and Save. */}
      <EntityEditBar
        fields={terms.flatMap((term) => {
          const changed = changedIds.has(term.id);
          const hasError = Object.keys(errorsOf(term)).length > 0;
          return changed || hasError
            ? [
                {
                  key: term.id,
                  label: term.label || term.code || "New term",
                  changed,
                  hasError,
                },
              ]
            : [];
        })}
        backup="none"
        error={error?.text ?? null}
        errorCode={error?.code}
        saving={saving}
        locked={false}
        isNew={false}
        onDiscard={handleDiscard}
        onSave={() => save({})}
        onShowField={handleShowField}
      />
      {/* What entities get instead of a removed term. */}
      {usedTerms && (
        <ReplaceTermsDialog
          usedTerms={usedTerms}
          terms={kept}
          onCancel={() => setUsedTerms(null)}
          onAnswer={save}
        />
      )}
      {/* Question before leaving the page with unsaved changes. */}
      <EntityLeaveGuard
        changeCount={saving ? 0 : changedIds.size}
        backup="none"
      />
    </Stack>
  );
}
