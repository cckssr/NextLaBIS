"use client";

import {
  Autocomplete,
  Button,
  Checkbox,
  Input,
  Modal,
  SegmentedControl,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";

import {
  formatScope,
  getRoleChoices,
  getRolesOf,
  ROLE_LABELS,
  ROLE_RIGHTS,
  SERVER_SCOPE,
} from "@/lib/access/access";
import { requestNewRole } from "@/lib/access/accessRequests";
import type {
  AssignableRole,
  Grantee,
  GranteeChoices,
  RoleEntry,
  RoleScope,
} from "@/lib/access/model";
import { formatUserName } from "@/lib/utils/userFunctions";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { showDone } from "./UndoNotice.client";
import { useSettingsForm } from "./useSettingsForm";
import { UserInput } from "./UserInput.client";

export interface AddRoleButtonProps {
  /** Who gets the role; without it, the form asks. */
  grantee?: Grantee;
  /** Whom the form suggests. */
  choices?: GranteeChoices;
  /** Spaces and projects to choose from. */
  places: readonly RoleScope[];
  /** Roles that exist, to find those of the same user or group. */
  roles?: readonly RoleEntry[];
  /** The role can apply to the whole server. @default false */
  withServer?: boolean;
  /** The main action of the page, not one of a section. @default false */
  isMain?: boolean;
  /** By default the server does it. */
  onAssign?: typeof requestNewRole;
}

interface RoleFormProps extends Omit<
  AddRoleButtonProps,
  "onAssign" | "isMain"
> {
  onAssign: typeof requestNewRole;
  onClose: () => void;
}

function RoleForm({
  grantee,
  choices,
  places,
  roles = [],
  withServer = false,
  onAssign,
  onClose,
}: RoleFormProps) {
  const router = useRouter();
  const names = new Map(
    choices?.users.map((user) => [user.userId, formatUserName(user)]),
  );
  const scopes = withServer ? [SERVER_SCOPE, ...places] : places;
  /** What this user or group may do there already. */
  const getStored = (next: {
    kind: Grantee["kind"];
    id: string;
    scope: RoleScope | null;
  }) =>
    getRolesOf(roles, { kind: next.kind, id: next.id.trim() }).filter(
      ({ scope }) => scope === next.scope,
    );
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: {
      kind: grantee?.kind ?? "USER",
      id: grantee?.id ?? "",
      // A space has only itself and its projects, so the space comes first.
      scope: withServer ? null : (places[0] ?? null),
      role: null as AssignableRole | null,
      replaces: true,
    },
    check: (next) => ({
      ...(!next.id.trim() && { id: "Required" }),
      ...(!next.scope && { scope: "Required" }),
      ...(!next.role
        ? { role: "Required" }
        : getStored(next).some(({ role }) => role === next.role) && {
            role: "Assigned there already",
          }),
    }),
    onSubmit: (next) => {
      const role = {
        grantee: { kind: next.kind, id: next.id.trim() },
        scope: next.scope!,
        role: next.role!,
      };
      const [stored, ...others] = getStored(next);
      return stored && others.length === 0 && next.replaces
        ? onAssign(role, stored.id)
        : onAssign(role);
    },
    onDone: () => {
      const { id, scope, role } = values;
      const name = names.get(id.trim()) ?? id.trim();
      showDone(
        `${name} now has the role ${ROLE_LABELS[role!].toLowerCase()} for ${formatScope(scope!)}`,
      );
      onClose();
      router.refresh();
    },
  });
  const stored = getStored(values);
  const isReplacing = stored.length === 1 && values.replaces;
  const isUser = values.kind === "USER";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
    >
      <Stack>
        {/* Who gets the role. */}
        {!grantee && (
          <>
            <Input.Wrapper label="For" labelElement="div">
              <SegmentedControl
                fullWidth
                aria-label="For"
                data={[
                  { value: "USER", label: "User" },
                  { value: "GROUP", label: "Group" },
                ]}
                value={values.kind}
                disabled={sending}
                onChange={(value) =>
                  set({ kind: value as Grantee["kind"], id: "" })
                }
              />
            </Input.Wrapper>
            {isUser ? (
              <UserInput
                label="User ID"
                withAsterisk
                aria-required
                data-autofocus
                users={choices?.users ?? []}
                {...field("id")}
                value={values.id}
                onChange={(id) => set({ id })}
              />
            ) : (
              <Autocomplete
                label="Group"
                withAsterisk
                aria-required
                autoComplete="off"
                spellCheck={false}
                limit={50}
                data={(choices?.groups ?? []).map(({ code }) => code)}
                {...field("id")}
                value={values.id}
                onChange={(id) => set({ id })}
              />
            )}
          </>
        )}
        {/* Where it applies. */}
        <Select
          label="Applies to"
          withAsterisk
          aria-required
          searchable
          limit={50}
          nothingFoundMessage="No space or project"
          data={scopes.map((value) => ({ value, label: formatScope(value) }))}
          {...field("scope")}
          value={values.scope}
          onChange={(scope) =>
            set({
              scope,
              // Not every role exists everywhere.
              role:
                scope &&
                values.role &&
                getRoleChoices(scope).includes(values.role)
                  ? values.role
                  : null,
            })
          }
        />
        {/* What it allows. */}
        <Select
          label="Role"
          withAsterisk
          aria-required
          data={(values.scope ? getRoleChoices(values.scope) : []).map(
            (value) => ({ value, label: ROLE_LABELS[value] }),
          )}
          renderOption={({ option }) => (
            <div>
              <Text size="sm">{option.label}</Text>
              <Text size="xs" c="dimmed">
                {ROLE_RIGHTS[option.value as AssignableRole]}
              </Text>
            </div>
          )}
          {...field("role")}
          disabled={sending || !values.scope}
          value={values.role}
          onChange={(role) => set({ role: role as AssignableRole | null })}
        />
        {/* Two roles in one place: only the one with more rights counts. */}
        {stored.length === 1 && (
          <Checkbox
            label={`Replace the role ${ROLE_LABELS[stored[0].role].toLowerCase()}, which is assigned there already`}
            checked={values.replaces}
            disabled={sending}
            onChange={(event) => set({ replaces: event.currentTarget.checked })}
          />
        )}
        {stored.length > 1 && (
          <Text size="sm" c="dimmed">
            Assigned there already:{" "}
            {stored
              .map(({ role }) => ROLE_LABELS[role].toLowerCase())
              .join(", ")}
          </Text>
        )}
        <SettingsFormFooter
          action={isReplacing ? "Replace role" : "Add role"}
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/**
 * Button with the form that gives a role to a user or a group. Only the
 * buttons of the form close it and lose the input.
 */
export function AddRoleButton({
  onAssign = requestNewRole,
  isMain = false,
  ...form
}: AddRoleButtonProps) {
  const [opened, dialog] = useDisclosure();
  return (
    <>
      <Button
        variant={isMain ? undefined : "default"}
        size={isMain ? undefined : "xs"}
        leftSection={<IconPlus size={isMain ? 16 : 14} aria-hidden />}
        onClick={dialog.open}
      >
        Add role
      </Button>
      <Modal
        opened={opened}
        onClose={dialog.close}
        title={form.grantee ? `New role for ${form.grantee.id}` : "New role"}
        closeOnClickOutside={false}
        closeOnEscape={false}
        closeButtonProps={{ "aria-label": "Close" }}
      >
        <RoleForm {...form} onAssign={onAssign} onClose={dialog.close} />
      </Modal>
    </>
  );
}
