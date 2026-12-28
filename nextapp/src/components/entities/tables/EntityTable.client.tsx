"use client";

import { useMemo } from "react";

import type { EntityTableRow } from "@/lib/entities/entityList";
import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import {
  ENTITY_COLUMNS,
  OWNER_COLUMNS,
  useEntityTableData,
  type OwnerColumn,
} from "./entityTableData";
import { ROWS_WITHOUT_SEARCH } from "./searchThreshold";

export interface EntityTableProps {
  rows: readonly EntityTableRow[];
  /**
   * What the entities belong to, if that differs within the list, e.g. the
   * object of each dataset of a collection.
   */
  ownerColumns?: readonly OwnerColumn[];
}

const OPTIONAL_COLUMNS = ["name", "type", "description"] as const;
const NO_OWNER_COLUMNS: readonly OwnerColumn[] = [];

/**
 * Entities listed in a section of an entity page; code and name link to
 * the page of the entity. All columns but code and date are only shown if a row has a
 * value for them, the search only if there are many rows. The section around
 * it shows the number of rows and the empty state.
 */
export function EntityTable({
  rows,
  ownerColumns = NO_OWNER_COLUMNS,
}: EntityTableProps) {
  const columns = useMemo(() => {
    const hidden: string[] = [
      ...OWNER_COLUMNS.filter((key) => !ownerColumns.includes(key)),
      ...[...OPTIONAL_COLUMNS, ...ownerColumns].filter(
        (key) => !rows.some((row) => row[key]),
      ),
    ];
    return ENTITY_COLUMNS.filter(({ key }) => !hidden.includes(key));
  }, [rows, ownerColumns]);

  const data = useEntityTableData(rows);

  return (
    <SortableTable
      data={data}
      columns={columns}
      rowKey="permId"
      showSearch={rows.length > ROWS_WITHOUT_SEARCH}
      highlightOnHover
    />
  );
}
