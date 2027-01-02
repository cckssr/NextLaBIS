"use client";

import { Button, Group, Stack, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useDeferredValue } from "react";

import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import { filterByText, getRolesOf, groupHref } from "@/lib/access/access";
import { requestNewGroup } from "@/lib/access/accessRequests";
import type { ServerAccess } from "@/lib/access/model";
import { formatCount } from "@/lib/utils/pluralize";
import { GroupDialog } from "./GroupDialog.client";
import { HiddenAccessNotice } from "./HiddenAccessNotice.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface GroupListProps extends Pick<
  ServerAccess,
  "groups" | "roles" | "canManage"
> {
  /** By default the server does it. */
  onCreate?: typeof requestNewGroup;
}

const COLUMNS = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "description", label: "Description", width: "45%" },
  { key: "members", label: "Members" },
  { key: "roles", label: "Roles" },
];

/** All groups of users. */
export function GroupList({
  groups,
  roles,
  canManage,
  onCreate = requestNewGroup,
}: GroupListProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);
  const shown = filterByText(
    groups ?? [],
    shownText,
    ({ code, description }) => `${code} ${description ?? ""}`,
  );
  return (
    <Stack gap="md">
      {/* What the list shows, and a new group. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Groups
        </Title>
        {canManage && (
          <Button
            leftSection={<IconPlus size={16} aria-hidden />}
            onClick={dialog.open}
          >
            New group
          </Button>
        )}
      </Group>
      {groups ? (
        <>
          <TypeListFilter
            placeholder="Code or description"
            defaultText={text}
            onTextChange={(value) => address.set("q", value)}
            scope="all"
            onScopeChange={() => undefined}
            result={formatCount(shown.length, "group")}
          />
          <SortableTable
            data={shown.map(({ code, description, members }) => ({
              code,
              description: description ?? "",
              href: groupHref(code),
              members: members.length,
              roles: getRolesOf(roles ?? [], { kind: "GROUP", id: code })
                .length,
            }))}
            columns={COLUMNS}
            rowKey="code"
            showSearch={false}
            emptyMessage={text ? "No group matches the filter" : "No groups"}
          />
        </>
      ) : (
        <HiddenAccessNotice name="groups" />
      )}
      <GroupDialog
        opened={opened}
        onClose={dialog.close}
        onSubmit={({ code, description }) => onCreate(code, description)}
        // A new group needs members next.
        onDone={(code) => router.push(groupHref(code))}
      />
    </Stack>
  );
}
