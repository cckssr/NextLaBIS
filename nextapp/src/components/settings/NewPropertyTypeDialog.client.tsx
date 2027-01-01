"use client";

import { requestNewPropertyType } from "@/lib/masterdata/typeRequests";
import type {
  PropertyTypeSettings,
  TypeChangeResult,
} from "@/lib/masterdata/typeSettings";
import { PropertyTypeForm } from "./PropertyTypeForm.client";
import {
  TypeFormDialog,
  type TypeFormDialogProps,
} from "./TypeFormDialog.client";

export interface NewPropertyTypeDialogProps extends Pick<
  TypeFormDialogProps,
  "opened" | "onClose" | "onLoadChoices"
> {
  onCreated: (code: string) => void;
  /** By default the server creates it. */
  onCreate?: (settings: PropertyTypeSettings) => Promise<TypeChangeResult>;
}

/** Creates a property type, from the list of all or while editing a type. */
export function NewPropertyTypeDialog({
  onCreated,
  onCreate = requestNewPropertyType,
  ...dialog
}: NewPropertyTypeDialogProps) {
  return (
    <TypeFormDialog title="New property type" {...dialog}>
      {(choices) => (
        <PropertyTypeForm
          choices={choices}
          onSubmit={onCreate}
          onDone={onCreated}
          onCancel={dialog.onClose}
        />
      )}
    </TypeFormDialog>
  );
}
