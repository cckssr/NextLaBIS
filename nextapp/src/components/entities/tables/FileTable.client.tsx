"use client";

import { useMemo } from "react";

import { fileHref } from "@/lib/files/fileParams";
import type { FileOwnerKind } from "@/lib/files/model";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { formatFileSize } from "@/lib/utils/formatFileSize";
import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { ROWS_WITHOUT_SEARCH } from "./searchThreshold";

export interface FileTableProps {
  /** Files of one owner; folders are left out, the paths show them. */
  files: readonly OpenbisFile[];
  /** Kind of the owner. */
  kind: FileOwnerKind;
}

const COLUMNS: ColumnDef[] = [
  {
    key: "path",
    label: "File",
    minWidth: 200,
    linkKey: "href",
    download: true,
  },
  { key: "size", label: "Size", displayKey: "sizeText" },
  { key: "modified", label: "Last modified", displayKey: "modifiedDay" },
];

/**
 * Files of an object, collection, or dataset, with their path, which downloads
 * the file. The section around it shows the number of files and the empty
 * state.
 */
export function FileTable({ files, kind }: FileTableProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();

  const data = useMemo(
    () =>
      files.map(({ ownerPermId, path, size, lastModified }) => ({
        path: path.replace(/^\//, ""),
        href: fileHref({ ownerKind: kind, ownerPermId, path }),
        // Files of unknown size come first.
        size: size ?? -1,
        sizeText: size === undefined ? "" : formatFileSize(size, locale),
        // Sorts correctly as text, unlike the day as shown.
        modified: lastModified?.toISOString() ?? "",
        modifiedDay: lastModified
          ? formatDay(lastModified, locale, timeZone)
          : "",
      })),
    [files, kind, locale, timeZone],
  );

  // The files of datasets have no dates.
  const hasDates = files.some(({ lastModified }) => lastModified);
  const columns = useMemo(
    () => COLUMNS.filter(({ key }) => key !== "modified" || hasDates),
    [hasDates],
  );

  return (
    <SortableTable
      data={data}
      columns={columns}
      rowKey="path"
      showSearch={files.length > ROWS_WITHOUT_SEARCH}
      highlightOnHover
    />
  );
}
