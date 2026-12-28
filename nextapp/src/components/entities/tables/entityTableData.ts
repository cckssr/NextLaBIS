import { useMemo } from "react";

import type { EntityTableRow } from "@/lib/entities/entityList";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { toPlainText } from "@/lib/richText/richTextValue";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { entityHref } from "@/lib/utils/entityHref";
import type { ColumnDef } from "@/components/shared/SortableTable/SortableTable.client";

export type OwnerColumn = "object" | "collection";
export const OWNER_COLUMNS: readonly OwnerColumn[] = ["object", "collection"];

/** All columns a table of entities can have. */
export const ENTITY_COLUMNS: ColumnDef[] = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "name", label: "Name", linkKey: "href", minWidth: 200 },
  { key: "type", label: "Type" },
  { key: "object", label: "Object", linkKey: "objectHref" },
  { key: "collection", label: "Collection", linkKey: "collectionHref" },
  { key: "description", label: "Description", minWidth: 260 },
  { key: "modified", label: "Last modified", displayKey: "modifiedDay" },
];

/** The values of the columns, as `SortableTable` takes them. */
export function useEntityTableData(rows: readonly EntityTableRow[]) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  return useMemo(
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
}
