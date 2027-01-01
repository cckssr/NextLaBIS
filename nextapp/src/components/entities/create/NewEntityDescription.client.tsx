"use client";

import { Fieldset, Input } from "@mantine/core";
import { useId, useMemo } from "react";

import { ObjectLinkForm } from "@/components/properties/reference/ObjectLinkForm.client";
import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";
import { RichTextInput } from "@/components/shared/RichText/RichTextInput.client";

export interface NewEntityDescriptionProps {
  /** HTML as the openBIS ELN stores it; `""` for none. */
  value: string;
  onChange: (value: string) => void;
}

/** What the new space or project is about. A part of the edit mode, always optional. */
export function NewEntityDescription({
  value,
  onChange,
}: NewEntityDescriptionProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const focus = () => document.getElementById(id)?.focus();
  const changed = value !== "";
  const fields = useMemo(
    () =>
      changed
        ? [
            {
              key: "new-entity-description",
              label: "Description",
              changed,
              hasError: false,
            },
          ]
        : [],
    [changed],
  );
  const { saving } = useEntityEditPart(
    { fields, locked: false, backup: "none" },
    {
      prepare: () => ({}),
      applyResult: () => [],
      discard: () => {
        onChange("");
        return () => onChange(value);
      },
      focus,
      focusFirstError: () => false,
      focusField: focus,
    },
  );
  return (
    <Fieldset variant="unstyled" mx={0} miw={0} disabled={saving}>
      {/* A `label` element cannot name an editable text, so a click does it. */}
      <Input.Label id={labelId} labelElement="div" onClick={focus}>
        Description
      </Input.Label>
      <RichTextInput
        objectForm={ObjectLinkForm}
        id={id}
        label="Description"
        labelledBy={labelId}
        value={value}
        onChange={(next) => onChange(next ?? "")}
      />
    </Fieldset>
  );
}
