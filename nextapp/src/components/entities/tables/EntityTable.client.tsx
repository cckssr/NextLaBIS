"use client";

import { useMemo } from "react";

import type {
  EntityRef,
  EntityTypeRef,
  OpenbisEntityBase,
  Rel,
} from "@/lib/model/OpenBISModel";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { toPlainText } from "@/lib/richText/richTextValue";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { entityHref } from "@/lib/utils/entityHref";
import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { ROWS_WITHOUT_SEARCH } from "./searchThreshold";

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
  /** The collection an object or dataset is in, if any. */
  collection?: Rel<EntityRef<"COLLECTION">>;
}

type OwnerColumn = "object" | "collection";

export interface EntityTableProps {
  rows: readonly EntityTableRow[];
  /**
   * What the entities belong to, if that differs within the list, e.g. the
   * object of each dataset of a collection.
   */
  ownerColumns?: readonly OwnerColumn[];
}

const COLUMNS: ColumnDef[] = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "name", label: "Name", linkKey: "href", minWidth: 200 },
  { key: "type", label: "Type" },
  { key: "object", label: "Object", linkKey: "objectHref" },
  { key: "collection", label: "Collection", linkKey: "collectionHref" },
  { key: "description", label: "Description", minWidth: 260 },
  { key: "modified", label: "Last modified", displayKey: "modifiedDay" },
];

const OPTIONAL_COLUMNS = ["name", "type", "description"] as const;
const OWNER_COLUMNS: readonly OwnerColumn[] = ["object", "collection"];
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
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();

  const columns = useMemo(() => {
    const hidden: string[] = [
      ...OWNER_COLUMNS.filter((key) => !ownerColumns.includes(key)),
      ...[...OPTIONAL_COLUMNS, ...ownerColumns].filter(
        (key) => !rows.some((row) => row[key]),
      ),
    ];
    return COLUMNS.filter(({ key }) => !hidden.includes(key));
  }, [rows, ownerColumns]);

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
        collection: row.collection?.code ?? "",
        collectionHref: row.collection
          ? entityHref("COLLECTION", row.collection.permId)
          : "",
        description: toPlainText(row.description ?? ""),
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
