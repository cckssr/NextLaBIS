"use client";

import { Modal, MultiSelect, Stack, TextInput } from "@mantine/core";

import {
  checkTypeGroup,
  cleanTypeGroup,
  EMPTY_TYPE_GROUP,
  toMembershipChange,
  type TypeGroup,
  type TypeGroupChange,
  type TypeGroupSettings,
} from "@/lib/masterdata/typeGroups";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface TypeGroupDialogProps {
  /** As it is now; without it, the form creates one. */
  group?: TypeGroup;
  /** Codes of all object types. */
  typeCodes: readonly string[];
  opened: boolean;
  onClose: () => void;
  onCreate: (settings: TypeGroupSettings) => Promise<TypeChangeResult>;
  onChange: (
    code: string,
    change: TypeGroupChange,
  ) => Promise<TypeChangeResult>;
  onDone: (code: string) => void;
}

/** Code of a group, and the object types in it. */
export function TypeGroupDialog({
  opened,
  onClose,
  ...form
}: TypeGroupDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={form.group ? `Edit ${form.group.code}` : "New group"}
      closeOnClickOutside={false}
      closeOnEscape={false}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <TypeGroupForm {...form} onCancel={onClose} />
    </Modal>
  );
}

/** Mounted with the dialog, so that it starts with the stored values. */
function TypeGroupForm({
  group,
  typeCodes,
  onCreate,
  onChange,
  onDone,
  onCancel,
}: Omit<TypeGroupDialogProps, "opened" | "onClose"> & {
  onCancel: () => void;
}) {
  const initial: TypeGroupSettings = group ?? EMPTY_TYPE_GROUP;
  const toChange = (values: TypeGroupSettings) =>
    toMembershipChange(initial.typeCodes, values.typeCodes);
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: { code: initial.code, typeCodes: initial.typeCodes },
    check: (settings) =>
      // An old code can have signs that a new one must not have.
      group && settings.code === group.code ? {} : checkTypeGroup(settings),
    onSubmit: (settings) => {
      const cleaned = cleanTypeGroup(settings);
      return group
        ? onChange(group.code, {
            ...(cleaned.code !== group.code && { code: cleaned.code }),
            ...toChange(cleaned),
          })
        : onCreate(cleaned);
    },
    onDone,
  });
  const { added, removed } = toChange(values);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <Stack>
        <TextInput
          label="Code"
          withAsterisk
          aria-required
          data-autofocus={!group || undefined}
          autoComplete="off"
          spellCheck={false}
          {...field("code")}
          value={values.code}
          onChange={(event) =>
            set({ code: event.currentTarget.value.toUpperCase() })
          }
        />
        <MultiSelect
          label="Object types"
          description="A type can be in several groups"
          data={[...typeCodes]}
          searchable
          clearable
          hidePickedOptions
          nothingFoundMessage="No such type"
          {...field("typeCodes")}
          value={values.typeCodes}
          onChange={(codes) => set({ typeCodes: codes })}
        />
        <SettingsFormFooter
          action={group ? "Save" : "Create group"}
          sending={sending}
          disabled={
            group !== undefined &&
            values.code.trim() === group.code &&
            added.length + removed.length === 0
          }
          failure={failure}
          onCancel={onCancel}
        />
      </Stack>
    </form>
  );
}
