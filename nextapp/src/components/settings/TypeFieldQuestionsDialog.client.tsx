"use client";

import { Button, Group, List, Modal, Stack, Text } from "@mantine/core";
import { useMemo } from "react";

import { PropertyFieldGrid } from "@/components/properties/form/PropertyFieldGrid.client";
import { useFieldLeave } from "@/components/properties/form/useFieldLeave";
import { usePropertyForm } from "@/components/properties/form/usePropertyForm";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { TypeKind } from "@/lib/masterdata/model";
import type {
  TypeFieldAnswers,
  TypeFieldQuestions,
} from "@/lib/masterdata/typeFields";
import type { SearchObjects } from "@/lib/objects/model";
import type { PropertyAssignment } from "@/lib/properties/model";
import { formatCount } from "@/lib/utils/pluralize";

const NO_VALUES = {};

export interface TypeFieldQuestionsDialogProps {
  kind: TypeKind;
  /** Read once: another question needs another `key`. */
  questions: TypeFieldQuestions;
  /** The properties that the questions are about, and maybe more. */
  assignments: readonly PropertyAssignment[];
  onSearchObjects?: SearchObjects;
  onCancel: () => void;
  onAnswer: (answers: TypeFieldAnswers) => void;
}

/**
 * Asks what the change of a type means for entities that exist: which values
 * are lost for good, and what those get that lack a value from now on.
 */
export function TypeFieldQuestionsDialog({
  kind,
  questions: { valuesToDelete, missingValues },
  assignments,
  onSearchObjects,
  onCancel,
  onAnswer,
}: TypeFieldQuestionsDialogProps) {
  const noun = ENTITY_KIND_LABELS[kind].toLowerCase();
  const labels = new Map(
    assignments.map(({ propertyType: { code, label } }) => [code, label]),
  );
  const deleted = Object.entries(valuesToDelete);
  const missing = useMemo(
    () =>
      assignments
        .filter(({ propertyType }) => propertyType.code in missingValues)
        .map((assignment): PropertyAssignment => ({
          ...assignment,
          // openBIS takes one value for all.
          propertyType: { ...assignment.propertyType, multiValue: false },
          showInEditView: true,
        })),
    [assignments, missingValues],
  );
  const form = usePropertyForm({
    assignments: missing,
    properties: NO_VALUES,
  });
  const trackLeaving = useFieldLeave(form.leaveField);

  function handleConfirm() {
    const patch = form.prepare();
    if (!patch) return;
    onAnswer({
      deleteValuesOf: deleted.map(([code]) => code),
      initialValues: Object.fromEntries(
        Object.entries(patch.properties ?? {}).map(([code, value]) => [
          code,
          Array.isArray(value) ? JSON.stringify(value) : String(value),
        ]),
      ),
    });
  }

  return (
    <Modal
      opened
      onClose={onCancel}
      title={
        deleted.length > 0
          ? "Delete values for good?"
          : `Values for the ${noun}s that exist`
      }
      size="lg"
      closeButtonProps={{ "aria-label": "Back to editing" }}
    >
      <Stack gap="md">
        {/* Values that the change deletes. */}
        {deleted.length > 0 && (
          <Stack gap="xs">
            <Text size="sm">
              openBIS deletes the values of the removed properties together with
              their history. Nobody can bring them back.
            </Text>
            <List size="sm">
              {deleted.map(([code, count]) => (
                <List.Item key={code} style={{ overflowWrap: "anywhere" }}>
                  {labels.get(code) ?? code}: in {formatCount(count, noun)}
                </List.Item>
              ))}
            </List>
          </Stack>
        )}
        {/* Values for what becomes mandatory. */}
        {missing.length > 0 && (
          <Stack gap="xs">
            <Text size="sm">
              These properties become mandatory. Enter the value that openBIS
              puts into every {noun} without one:{" "}
              {missing
                .map(
                  ({ propertyType: { code, label } }) =>
                    `${formatCount(missingValues[code], noun)} without ${label}`,
                )
                .join(", ")}
              .
            </Text>
            <PropertyFieldGrid
              assignments={missing}
              form={form}
              mode="edit"
              onSearchObjects={onSearchObjects}
              idPrefix="initial"
              trackLeaving={trackLeaving}
              isNew
            />
          </Stack>
        )}
        {/* Going back is the default. */}
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel}>
            Back to editing
          </Button>
          <Button
            color={deleted.length > 0 ? "danger" : undefined}
            onClick={handleConfirm}
          >
            {deleted.length > 0 ? "Delete values and save" : "Save"}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
