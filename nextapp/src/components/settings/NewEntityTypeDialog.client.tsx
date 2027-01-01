"use client";

import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { TypeKind } from "@/lib/masterdata/model";
import { requestNewEntityType } from "@/lib/masterdata/typeRequests";
import { EntityTypeForm } from "./EntityTypeForm.client";
import {
  TypeFormDialog,
  type TypeFormDialogProps,
} from "./TypeFormDialog.client";

export interface NewEntityTypeDialogProps extends Pick<
  TypeFormDialogProps,
  "opened" | "onClose" | "onLoadChoices"
> {
  kind: TypeKind;
  onCreated: (code: string) => void;
  /** By default the server creates it. */
  onCreate?: typeof requestNewEntityType;
}

/** Creates a type without fields; these come next. */
export function NewEntityTypeDialog({
  kind,
  onCreated,
  onCreate = requestNewEntityType,
  ...dialog
}: NewEntityTypeDialogProps) {
  return (
    <TypeFormDialog
      title={`New ${ENTITY_KIND_LABELS[kind].toLowerCase()} type`}
      {...dialog}
    >
      {(choices) => (
        <EntityTypeForm
          kind={kind}
          choices={choices}
          onSubmit={(settings) => onCreate(kind, settings)}
          onDone={onCreated}
          onCancel={dialog.onClose}
        />
      )}
    </TypeFormDialog>
  );
}
