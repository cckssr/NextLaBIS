"use client";

import type { OpenbisEntityBase } from "../../lib/model/OpenBISModel";
import { entityHref } from "../../lib/utils/entityHref";
import {
  SortableTable,
  type ColumnDef,
} from "../shared/SortableTable/Table.client";

export interface EntityTableRow extends Pick<
  OpenbisEntityBase,
  "kind" | "permId" | "code" | "description" | "modificationDate"
> {
  /** Code of the entity type; projects have none. */
  type?: string;
}

export interface EntityTableProps {
  rows: readonly EntityTableRow[];
}

const COLUMNS: ColumnDef[] = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "type", label: "Type" },
  { key: "description", label: "Description" },
  { key: "modified", label: "Last modified" },
];

/**
 * Entities listed in a section of an entity page; the code links to the page
 * of the entity. The section shows the number of rows and the empty state.
 */
export function EntityTable({ rows }: EntityTableProps) {
  const columns = rows.some((row) => row.type)
    ? COLUMNS
    : COLUMNS.filter((column) => column.key !== "type");
  return (
    <SortableTable
      data={rows.map((row) => ({
        permId: row.permId,
        href: entityHref(row.kind, row.permId),
        code: row.code,
        type: row.type ?? "",
        description: row.description ?? "",
        // ISO dates sort correctly as text.
        modified: row.modificationDate.toISOString().slice(0, 10),
      }))}
      columns={columns}
      rowKey="permId"
      highlightOnHover
    />
  );
}
