"use client";

import { Button, Group, Modal, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";

import type { TermSettings } from "@/lib/masterdata/vocabulary";

export interface ReplaceTermsDialogProps {
  /** Number of entities with each removed term. */
  usedTerms: Record<string, number>;
  /** The terms that stay. */
  terms: readonly TermSettings[];
  onCancel: () => void;
  /** Gets the new term for each removed one. */
  onAnswer: (replacements: Record<string, string>) => void;
}

/** Asks which terms entities get instead of removed ones. */
export function ReplaceTermsDialog({
  usedTerms,
  terms,
  onCancel,
  onAnswer,
}: ReplaceTermsDialogProps) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const used = Object.entries(usedTerms);
  const choices = terms.map(({ code, label }) => ({
    value: code,
    label: label ? `${label} (${code})` : code,
  }));
  return (
    <Modal
      opened
      onClose={onCancel}
      title="Replace removed terms"
      closeButtonProps={{ "aria-label": "Back to editing" }}
    >
      <Stack>
        <Text size="sm">
          These terms are in use. openBIS removes them only if another term
          takes their place everywhere. This cannot be undone.
        </Text>
        {/* The new term for each. */}
        {used.map(([code, count]) => (
          <Select
            key={code}
            label={`Instead of ${code}`}
            description={`In ${count === 1 ? "1 entity" : `${count} entities`} that you can see`}
            styles={{ label: { overflowWrap: "anywhere" } }}
            placeholder="Choose a term"
            searchable
            nothingFoundMessage="No term matches"
            data={choices}
            value={chosen[code] ?? null}
            onChange={(value) =>
              setChosen((now) => ({ ...now, [code]: value ?? "" }))
            }
          />
        ))}
        {/* Going back is the default. */}
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel}>
            Back to editing
          </Button>
          <Button
            color="danger"
            disabled={used.some(([code]) => !chosen[code])}
            onClick={() => onAnswer(chosen)}
          >
            Replace and save
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
