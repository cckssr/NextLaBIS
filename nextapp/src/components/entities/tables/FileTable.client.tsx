"use client";

import { useMemo } from "react";

import type { OpenbisFile } from "../../../lib/model/OpenBISModel";
import { useDisplayLocale } from "../../../lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "../../../lib/properties/format/displayTimeZoneContext";
import { formatDay } from "../../../lib/utils/datetimeFunctions";
import { formatFileSize } from "../../../lib/utils/formatFileSize";
import {
  SortableTable,
  type ColumnDef,
} from "../../shared/SortableTable/SortableTable.client";

export interface FileTableProps {
  /** Files of one owner; folders are left out, the paths show them. */
  files: readonly OpenbisFile[];
}

/** Rows a user can take in without searching. */
const ROWS_WITHOUT_SEARCH = 10;

const COLUMNS: ColumnDef[] = [
  { key: "path", label: "File", minWidth: 200 },
  { key: "size", label: "Size", displayKey: "sizeText" },
  { key: "modified", label: "Last modified", displayKey: "modifiedDay" },
];

/**
 * Files stored directly on an object or collection, with their path. The
 * section around it shows the number of files and the empty state.
 */
export function FileTable({ files }: FileTableProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();

  const data = useMemo(
    () =>
      files.map(({ path, size, lastModified }) => ({
        path: path.replace(/^\//, ""),
        // Files of unknown size come first.
        size: size ?? -1,
        sizeText: size === undefined ? "" : formatFileSize(size, locale),
        // Sorts correctly as text, unlike the day as shown.
        modified: lastModified?.toISOString() ?? "",
        modifiedDay: lastModified
          ? formatDay(lastModified, locale, timeZone)
          : "",
      })),
    [files, locale, timeZone],
  );

  return (
    <SortableTable
      data={data}
      columns={COLUMNS}
      rowKey="path"
      showSearch={files.length > ROWS_WITHOUT_SEARCH}
      highlightOnHover
    />
  );
}
