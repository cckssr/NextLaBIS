"use client";

import { Button, Group, Select, Stack, Text, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo } from "react";

import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { filterTypes, parseTypeScope } from "@/lib/masterdata/filterTypes";
import type { EntityTypeSummary, TypeKind } from "@/lib/masterdata/model";
import type { TypeGroup } from "@/lib/masterdata/typeGroups";
import {
  editTypeFieldsHref,
  TYPE_GROUPS_HREF,
  typeHref,
} from "@/lib/masterdata/typeHref";
import { formatCount } from "@/lib/utils/pluralize";
import { NewEntityTypeDialog } from "./NewEntityTypeDialog.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface EntityTypeListProps {
  kind: TypeKind;
  types: readonly EntityTypeSummary[];
  /** All groups of object types; `null` if these types have none. */
  groups?: readonly TypeGroup[] | null;
  /** The user is an administrator of the server. @default false */
  canManage?: boolean;
}

const COLUMNS = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "description", label: "Description", width: "60%" },
  { key: "fieldCount", label: "Properties", minWidth: 90 },
];

/** All types of a kind, each a link to its page. */
export function EntityTypeList({
  kind,
  types,
  groups,
  canManage = false,
}: EntityTypeListProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  const scope = parseTypeScope(address.get("show"));
  const groupCode = address.get("group");
  const group = groups?.find(({ code }) => code === groupCode);
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);

  const rows = useMemo(
    () =>
      filterTypes(
        group
          ? types.filter(({ code }) => group.typeCodes.includes(code))
          : types,
        shownText,
        scope,
      ).map((type) => ({
        code: type.code,
        description: type.description ?? "",
        fieldCount: type.fieldCount,
        href: typeHref(kind, type.code),
      })),
    [types, group, shownText, scope, kind],
  );

  return (
    <Stack gap="md">
      {/* What the list shows, and a new one. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          {ENTITY_KIND_LABELS[kind]} types
        </Title>
        <Group gap="xs">
          {/* The page of the groups, which has no entry in the navigation. */}
          {groups && (canManage || groups.length > 0) && (
            <Button component={Link} href={TYPE_GROUPS_HREF} variant="default">
              Type groups
            </Button>
          )}
          {canManage && (
            <Button
              leftSection={<IconPlus size={16} aria-hidden />}
              onClick={dialog.open}
            >
              New type
            </Button>
          )}
        </Group>
      </Group>
      <TypeListFilter
        placeholder="Code or description"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        scope={scope}
        scopes={types.some((type) => type.isInternal) ? ["all", "own"] : []}
        onScopeChange={(value) =>
          address.set("show", value === "all" ? "" : value)
        }
        result={formatCount(rows.length, "type")}
      >
        {/* Only the types of one group. */}
        {groups && groups.length > 0 && (
          <Select
            aria-label="Type group"
            placeholder="All groups"
            data={groups.map(({ code }) => code)}
            value={group?.code ?? null}
            onChange={(code) => address.set("group", code ?? "")}
            searchable
            clearable
            w={200}
          />
        )}
      </TypeListFilter>
      {/* An old link, or a group that somebody has renamed. */}
      {groups && groupCode && !group && (
        <Text size="sm" role="status" style={{ overflowWrap: "anywhere" }}>
          There is no type group {groupCode} any more. These are all types.
        </Text>
      )}
      <SortableTable
        data={rows}
        columns={COLUMNS}
        rowKey="code"
        showSearch={false}
        emptyMessage="No type matches the filter"
      />
      {canManage && (
        <NewEntityTypeDialog
          kind={kind}
          opened={opened}
          onClose={dialog.close}
          onCreated={(code) => router.push(editTypeFieldsHref(kind, code))}
        />
      )}
    </Stack>
  );
}
