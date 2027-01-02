"use client";

import { Modal, Stack, TextInput } from "@mantine/core";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface NewUserDialogProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (userId: string) => Promise<TypeChangeResult>;
  onDone: (userId: string) => void;
}

function NewUserForm({
  onClose,
  onSubmit,
  onDone,
}: Omit<NewUserDialogProps, "opened">) {
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: { userId: "" },
    check: ({ userId }) => (userId.trim() ? {} : { userId: "Required" }),
    onSubmit: ({ userId }) => onSubmit(userId.trim()),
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
        <TextInput
          label="User ID"
          description="As in the login service of openBIS, e.g. LDAP. Name and email address come from there."
          withAsterisk
          aria-required
          data-autofocus
          autoComplete="off"
          spellCheck={false}
          {...field("userId")}
          value={values.userId}
          onChange={(event) => set({ userId: event.currentTarget.value })}
        />
        <SettingsFormFooter
          action="Add user"
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Form that lets somebody use openBIS. */
export function NewUserDialog({ opened, ...form }: NewUserDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={form.onClose}
      title="Add user"
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <NewUserForm {...form} />
    </Modal>
  );
}
