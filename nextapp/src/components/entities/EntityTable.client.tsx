"use client";

import { useMemo } from "react";

import type {
  EntityRef,
  EntityTypeRef,
  OpenbisEntityBase,
  Rel,
} from "../../lib/model/OpenBISModel";
import { useDisplayLocale } from "../../lib/properties/displayLocaleContext";
import { useDisplayTimeZone } from "../../lib/properties/displayTimeZoneContext";
import { formatDay } from "../../lib/utils/datetimeFunctions";
import { entityHref } from "../../lib/utils/entityHref";
import {
  SortableTable,
  type ColumnDef,
} from "../shared/SortableTable/Table.client";

export interface EntityTableRow extends Pick<
  OpenbisEntityBase,
  "kind" | "permId" | "code" | "modificationDate"
> {
  /** Name from the properties, see `getEntityName`. */
  name?: string | null;
  /** Projects have none. */
  type?: EntityTypeRef;
  /** Only spaces and projects have one. */
  description?: string;
  /** The object a dataset belongs to, if any. */
  object?: Rel<EntityRef<"OBJECT">>;
}

export interface EntityTableProps {
  rows: readonly EntityTableRow[];
}

/** Rows a user can take in without searching. */
const ROWS_WITHOUT_SEARCH = 10;

const COLUMNS: ColumnDef[] = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "name", label: "Name", minWidth: 200 },
  { key: "type", label: "Type" },
  { key: "object", label: "Object", linkKey: "objectHref" },
  { key: "description", label: "Description", minWidth: 260 },
  { key: "modified", label: "Last modified", displayKey: "modifiedDay" },
];

const OPTIONAL_COLUMNS = ["name", "type", "object", "description"] as const;

/**
 * Entities listed in a section of an entity page; the code links to the page
 * of the entity. Name, type, object and description are only shown if a row
 * has them, the search only if there are many rows. The section around it
 * shows the number of rows and the empty state.
 */
export function EntityTable({ rows }: EntityTableProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();

  const columns = useMemo(() => {
    const empty: string[] = OPTIONAL_COLUMNS.filter(
      (key) => !rows.some((row) => row[key]),
    );
    return COLUMNS.filter(({ key }) => !empty.includes(key));
  }, [rows]);

  const data = useMemo(
    () =>
      rows.map((row) => ({
        permId: row.permId,
        href: entityHref(row.kind, row.permId),
        code: row.code,
        name: row.name ?? "",
        type: row.type?.code ?? "",
        object: row.object?.code ?? "",
        objectHref: row.object ? entityHref("OBJECT", row.object.permId) : "",
        description: row.description ?? "",
        // Sorts correctly as text, unlike the day as shown.
        modified: row.modificationDate.toISOString(),
        modifiedDay: formatDay(row.modificationDate, locale, timeZone),
      })),
    [rows, locale, timeZone],
  );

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
