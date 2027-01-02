"use client";

import {
  Autocomplete,
  Button,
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
  ROLE_LABELS,
  SERVER_SCOPE,
} from "@/lib/access/access";
import { requestNewRole } from "@/lib/access/accessRequests";
import type {
  AssignableRole,
  Grantee,
  GranteeChoices,
  RoleScope,
} from "@/lib/access/model";
import { formatUserName } from "@/lib/utils/userFunctions";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface AddRoleButtonProps {
  /** Who gets the role; without it, the form asks. */
  grantee?: Grantee;
  /** Whom the form suggests. */
  choices?: GranteeChoices;
  /** Spaces and projects to choose from. */
  places: readonly RoleScope[];
  /** The role can apply to the whole server. @default false */
  withServer?: boolean;
  /** The main action of the page, not one of a section. @default false */
  isMain?: boolean;
  /** By default the server does it. */
  onAssign?: typeof requestNewRole;
}

/** What the roles allow, for those who assign them. */
const ROLE_HINTS: Record<AssignableRole, string> = {
  ADMIN: "Everything, also giving roles to others",
  POWER_USER: "Also creates projects, and deletes",
  USER: "Creates and changes objects and datasets",
  OBSERVER: "Only reads",
  ETL_SERVER: "For programs that register data",
};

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
  withServer = false,
  onAssign,
  onClose,
}: RoleFormProps) {
  const router = useRouter();
  const scopes = withServer ? [SERVER_SCOPE, ...places] : places;
  const { values, set, field, submit, sending, failure } = useSettingsForm({
    initial: {
      kind: grantee?.kind ?? "USER",
      id: grantee?.id ?? "",
      // A space has only itself and its projects, so the space comes first.
      scope: withServer ? null : (places[0] ?? null),
      role: null as AssignableRole | null,
    },
    check: ({ id, scope, role }) => ({
      ...(!id.trim() && { id: "Required" }),
      ...(!scope && { scope: "Required" }),
      ...(!role && { role: "Required" }),
    }),
    onSubmit: ({ kind, id, scope, role }) =>
      onAssign({
        grantee: { kind, id: id.trim() },
        scope: scope!,
        role: role!,
      }),
    onDone: () => {
      onClose();
      router.refresh();
    },
  });
  const isUser = values.kind === "USER";
  const names = new Map(
    choices?.users.map((user) => [user.userId, formatUserName(user)]),
  );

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
            {/* Free text: openBIS 7 hides some users from administrators of a space. */}
            <Autocomplete
              label={isUser ? "User ID" : "Group"}
              withAsterisk
              aria-required
              data-autofocus
              autoComplete="off"
              spellCheck={false}
              limit={50}
              data={
                isUser
                  ? [...names.keys()]
                  : (choices?.groups ?? []).map(({ code }) => code)
              }
              filter={({ options, search }) =>
                options.filter(
                  (option) =>
                    "value" in option &&
                    `${option.value} ${names.get(option.value) ?? ""}`
                      .toLowerCase()
                      .includes(search.trim().toLowerCase()),
                )
              }
              renderOption={({ option }) => (
                <div>
                  <Text size="sm">{option.value}</Text>
                  {isUser && names.get(option.value) !== option.value && (
                    <Text size="xs" c="dimmed">
                      {names.get(option.value)}
                    </Text>
                  )}
                </div>
              )}
              {...field("id")}
              value={values.id}
              onChange={(id) => set({ id })}
            />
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
                {ROLE_HINTS[option.value as AssignableRole]}
              </Text>
            </div>
          )}
          {...field("role")}
          disabled={sending || !values.scope}
          value={values.role}
          onChange={(role) => set({ role: role as AssignableRole | null })}
        />
        <SettingsFormFooter
          action="Add role"
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Button with the form that gives a role to a user or a group. */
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
        closeButtonProps={{ "aria-label": "Close" }}
      >
        <RoleForm {...form} onAssign={onAssign} onClose={dialog.close} />
      </Modal>
    </>
  );
}
