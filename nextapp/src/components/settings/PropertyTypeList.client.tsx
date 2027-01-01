"use client";

import { Select, Stack, Title } from "@mantine/core";
import { useDeferredValue, useMemo } from "react";

import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import { describeDataType } from "@/lib/masterdata/describeAssignment";
import { filterTypes, parseTypeScope } from "@/lib/masterdata/filterTypes";
import type { PropertyTypeSummary } from "@/lib/masterdata/model";
import { propertyTypeHref } from "@/lib/masterdata/typeHref";
import { formatCount } from "@/lib/utils/pluralize";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface PropertyTypeListProps {
  types: readonly PropertyTypeSummary[];
}

const COLUMNS = [
  { key: "label", label: "Label", linkKey: "href" },
  { key: "code", label: "Code" },
  { key: "dataType", label: "Data type" },
  { key: "usageCount", displayKey: "usage", label: "Used in", minWidth: 110 },
];

/** All property types of the server, each a link to its page. */
export function PropertyTypeList({ types }: PropertyTypeListProps) {
  const address = useAddressState();
  const text = address.get("q") ?? "";
  const dataType = address.get("type");
  const scope = parseTypeScope(address.get("show"));
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);

  const dataTypes = useMemo(
    () => [...new Set(types.map((type) => type.dataType))].sort(),
    [types],
  );
  const rows = useMemo(
    () =>
      filterTypes(types, shownText, scope)
        .filter((type) => !dataType || type.dataType === dataType)
        .map((type) => ({
          code: type.code,
          label: type.label,
          dataType: describeDataType(type),
          usageCount: type.usageCount,
          usage: type.usageCount ? formatCount(type.usageCount, "type") : "–",
          href: propertyTypeHref(type.code),
        })),
    [types, shownText, scope, dataType],
  );

  return (
    <Stack gap="md">
      <Title order={1} size="h2">
        Property types
      </Title>
      <TypeListFilter
        placeholder="Label, code, or description"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        scope={scope}
        scopes={["all", "own", "unused"]}
        onScopeChange={(value) =>
          address.set("show", value === "all" ? "" : value)
        }
        result={formatCount(rows.length, "property type")}
      >
        <Select
          aria-label="Data type"
          placeholder="Any data type"
          data={dataTypes}
          value={dataType}
          onChange={(value) => address.set("type", value ?? "")}
          clearable
          searchable
          w={220}
        />
      </TypeListFilter>
      <SortableTable
        data={rows}
        columns={COLUMNS}
        rowKey="code"
        showSearch={false}
        emptyMessage="No property type matches the filter"
      />
    </Stack>
  );
}
