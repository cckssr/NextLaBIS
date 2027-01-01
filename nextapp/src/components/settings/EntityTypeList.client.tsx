"use client";

import { Button, Group, Stack, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo } from "react";

import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { filterTypes, parseTypeScope } from "@/lib/masterdata/filterTypes";
import type { EntityTypeSummary, TypeKind } from "@/lib/masterdata/model";
import { editTypeFieldsHref, typeHref } from "@/lib/masterdata/typeHref";
import { formatCount } from "@/lib/utils/pluralize";
import { NewEntityTypeDialog } from "./NewEntityTypeDialog.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface EntityTypeListProps {
  kind: TypeKind;
  types: readonly EntityTypeSummary[];
  /** The user is an administrator of the server. @default false */
  canManage?: boolean;
}

const COLUMNS = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "description", label: "Description", width: "60%" },
  { key: "fieldCount", label: "Fields", minWidth: 90 },
];

/** All types of a kind, each a link to its page. */
export function EntityTypeList({
  kind,
  types,
  canManage = false,
}: EntityTypeListProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  const scope = parseTypeScope(address.get("show"));
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);

  const rows = useMemo(
    () =>
      filterTypes(types, shownText, scope).map((type) => ({
        code: type.code,
        description: type.description ?? "",
        fieldCount: type.fieldCount,
        href: typeHref(kind, type.code),
      })),
    [types, shownText, scope, kind],
  );

  return (
    <Stack gap="md">
      {/* What the list shows, and a new one. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          {ENTITY_KIND_LABELS[kind]} types
        </Title>
        {canManage && (
          <Button
            leftSection={<IconPlus size={16} aria-hidden />}
            onClick={dialog.open}
          >
            New type
          </Button>
        )}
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
      />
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
