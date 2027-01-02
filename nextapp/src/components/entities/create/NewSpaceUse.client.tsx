"use client";

import { Radio, Stack } from "@mantine/core";
import { useMemo, useRef } from "react";

import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";
import {
  SPACE_USE_LABELS,
  SPACE_USES,
  type SpaceUse,
} from "@/lib/eln/inventory";

/** Who gets access to a new space. */
const USE_HINTS: Record<SpaceUse, string> = {
  NOTEBOOK: "For the work of a person or a group. Nobody else gets access.",
  INVENTORY:
    "For shared materials and methods. Everyone with a role in another inventory space can edit it.",
  INVENTORY_READ_ONLY:
    "Everyone with a role in another read-only inventory space can see it.",
};

export interface NewSpaceUseProps {
  value: SpaceUse;
  onChange: (value: SpaceUse) => void;
}

/** Whether a new space is for the lab notebook or the inventory. A part of the edit mode. */
export function NewSpaceUse({ value, onChange }: NewSpaceUseProps) {
  const ref = useRef<HTMLInputElement>(null);
  const changed = value !== "NOTEBOOK";
  const fields = useMemo(
    () =>
      changed
        ? [{ key: "new-space-use", label: "Part of", changed, hasError: false }]
        : [],
    [changed],
  );
  const focus = () => ref.current?.focus();
  const { saving } = useEntityEditPart(
    { fields, locked: false, backup: "none" },
    {
      prepare: () => ({}),
      applyResult: () => [],
      discard: () => {
        onChange("NOTEBOOK");
        return () => onChange(value);
      },
      focus,
      focusFirstError: () => false,
      focusField: focus,
    },
  );
  return (
    <Radio.Group
      label="Part of"
      value={value}
      onChange={(next) => onChange(next as SpaceUse)}
    >
      <Stack gap="xs" mt="xs">
        {SPACE_USES.map((use) => (
          <Radio
            key={use}
            ref={use === value ? ref : undefined}
            value={use}
            label={SPACE_USE_LABELS[use]}
            description={USE_HINTS[use]}
            disabled={saving}
          />
        ))}
      </Stack>
    </Radio.Group>
  );
}
