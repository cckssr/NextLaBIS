"use client";

import { Modal, Stack, Textarea, TextInput } from "@mantine/core";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

interface GroupSettings {
  code: string;
  description: string;
}

interface GroupFormProps {
  /** The group to change; without it, the form creates one. */
  stored?: GroupSettings;
  onClose: () => void;
  onSubmit: (group: GroupSettings) => Promise<TypeChangeResult>;
  onDone: (code: string) => void;
}

export interface GroupDialogProps extends GroupFormProps {
  opened: boolean;
}

function checkGroupCode(code: string): string | undefined {
  if (!code.trim()) return "Required";
  return /^[\w.-]+$/.test(code.trim())
    ? undefined
    : "Only letters, digits, and _ - .";
}

function GroupForm({ stored, onClose, onSubmit, onDone }: GroupFormProps) {
  const initial = stored ?? { code: "", description: "" };
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial,
    check: (group) => {
      const error = stored ? undefined : checkGroupCode(group.code);
      return error ? { code: error } : {};
    },
    onSubmit: ({ code, description }) =>
      onSubmit({ code: code.trim(), description: description.trim() }),
    onDone,
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <Stack>
        {/* openBIS cannot change the code. */}
        {!stored && (
          <TextInput
            label="Code"
            description="It cannot be changed later"
            withAsterisk
            aria-required
            data-autofocus
            autoComplete="off"
            spellCheck={false}
            {...field("code")}
            value={values.code}
            onChange={(event) =>
              set({ code: event.currentTarget.value.toUpperCase() })
            }
          />
        )}
        <Textarea
          label="Description"
          autosize
          minRows={2}
          maxRows={8}
          {...field("description")}
          value={values.description}
          onChange={(event) => set({ description: event.currentTarget.value })}
        />
        <SettingsFormFooter
          action={stored ? "Save" : "Create group"}
          sending={sending}
          disabled={stored && values.description.trim() === initial.description}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Form for a new group, or for the description of one. */
export function GroupDialog({ opened, ...form }: GroupDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={form.onClose}
      title={form.stored ? `Description of ${form.stored.code}` : "New group"}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <GroupForm {...form} />
    </Modal>
  );
}
