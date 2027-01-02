"use client";

import { Modal, Select, Stack, Text, Textarea } from "@mantine/core";

import { splitUserIds } from "@/lib/access/access";
import type { NewUsers } from "@/lib/access/model";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { formatCount } from "@/lib/utils/pluralize";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface NewUserDialogProps {
  /** IDs of the users who are in openBIS already. */
  knownIds: readonly string[];
  /** Codes of the groups to choose from. */
  groupCodes?: readonly string[];
  /** Everybody comes into this group; without it, the form asks. */
  groupCode?: string;
  opened: boolean;
  onClose: () => void;
  onSubmit: (users: NewUsers) => Promise<TypeChangeResult>;
  onDone: (users: NewUsers) => void;
}

function NewUserForm({
  knownIds,
  groupCodes = [],
  groupCode,
  onClose,
  onSubmit,
  onDone,
}: Omit<NewUserDialogProps, "opened">) {
  const toUsers = (values: { text: string; group: string | null }) => ({
    userIds: splitUserIds(values.text),
    groupCode: values.group ?? undefined,
  });
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: { text: "", group: groupCode ?? null },
    check: (next) => {
      const { userIds } = toUsers(next);
      if (userIds.length === 0) return { text: "Required" };
      // Without a group, there would be nothing to do.
      return !next.group && userIds.every((id) => knownIds.includes(id))
        ? { text: "In openBIS already" }
        : {};
    },
    onSubmit: (next) => onSubmit(toUsers(next)),
    onDone: () => onDone(toUsers(values)),
  });
  const { userIds } = toUsers(values);
  const known = userIds.filter((id) => knownIds.includes(id)).length;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <Stack>
        {/* Who it is, one or a pasted list. */}
        <Textarea
          label="User IDs"
          description="One per line, or separated by commas, as in the login service of openBIS, e.g. LDAP. Names and email addresses come from there."
          withAsterisk
          aria-required
          data-autofocus
          autoComplete="off"
          spellCheck={false}
          autosize
          minRows={2}
          maxRows={12}
          {...field("text")}
          value={values.text}
          onChange={(event) => set({ text: event.currentTarget.value })}
        />
        {/* Where their roles come from. */}
        {groupCode === undefined && groupCodes.length > 0 && (
          <Select
            label="User group"
            description="They get the roles of the group"
            placeholder="None"
            searchable
            clearable
            limit={50}
            nothingFoundMessage="No such group"
            data={[...groupCodes]}
            {...field("group")}
            value={values.group}
            onChange={(group) => set({ group })}
          />
        )}
        {/* What a pasted list amounts to. */}
        <Text size="sm" c="dimmed" role="status">
          {userIds.length > 1 && formatCount(userIds.length, "user")}
          {userIds.length > 1 && known > 0 && ", "}
          {known > 0 && `${known} in openBIS already`}
        </Text>
        <SettingsFormFooter
          action={userIds.length > 1 ? "Add users" : "Add user"}
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/**
 * Form that lets people use openBIS, and can put them into a group. Who is in
 * openBIS already only comes into the group. Only its buttons close it and
 * lose the input.
 */
export function NewUserDialog({ opened, ...form }: NewUserDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={form.onClose}
      title={form.groupCode ? `Add users to ${form.groupCode}` : "Add users"}
      closeOnClickOutside={false}
      closeOnEscape={false}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <NewUserForm {...form} />
    </Modal>
  );
}
