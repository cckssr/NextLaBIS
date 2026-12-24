"use client";

import type {
  EntityTypeRef,
  OpenbisEntityBase,
} from "../../lib/model/OpenBISModel";
import { entityHref } from "../../lib/utils/entityHref";
import {
  SortableTable,
  type ColumnDef,
} from "../shared/SortableTable/Table.client";

export interface EntityTableRow extends Pick<
  OpenbisEntityBase,
  "kind" | "permId" | "code" | "modificationDate"
> {
  /** Projects have none. */
  type?: EntityTypeRef;
  /** Only spaces and projects have one. */
  description?: string;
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
 * of the entity. Type and description are only shown for entities that have
 * them. The section shows the number of rows and the empty state.
 */
export function EntityTable({ rows }: EntityTableProps) {
  const columns = COLUMNS.filter(
    ({ key }) =>
      (key !== "type" && key !== "description") || rows.some((row) => row[key]),
  );
  return (
    <SortableTable
      data={rows.map((row) => ({
        permId: row.permId,
        href: entityHref(row.kind, row.permId),
        code: row.code,
        type: row.type?.code ?? "",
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
