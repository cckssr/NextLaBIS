"use client";

import { Group, Pagination, Text } from "@mantine/core";
import { useMemo } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { LIST_SORT_FIELDS } from "@/lib/entities/entityList";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatPropertyValue } from "@/lib/properties/format/formatPropertyValue";
import type { FilterField } from "@/lib/search/searchFilters";
import type { SearchResultPage, SearchRow } from "@/lib/search/model";
import {
  PROPERTY_PREFIX,
  SEARCH_PAGE_SIZE,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { parseSearchWords } from "@/lib/search/searchWords";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { entityHref } from "@/lib/utils/entityHref";
import classes from "./SearchResults.module.css";

const COLUMNS: ColumnDef[] = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "name", label: "Name", linkKey: "href", minWidth: 200 },
  { key: "found", label: "Found in", minWidth: 220 },
  { key: "type", label: "Type" },
  { key: "place", label: "Place" },
  { key: "modified", label: "Last modified", displayKey: "modifiedDay" },
];

/** Shown even if no row has a value. */
const FIXED_COLUMNS = ["code", "modified"];
const NOT_HIGHLIGHTED = ["modified"];

const sortFieldOf = (key: string) =>
  LIST_SORT_FIELDS.find((field) => field === key);

const foundText = ({ match }: SearchRow) =>
  match === "elsewhere"
    ? "Something linked to it"
    : match
      ? `${match.label}: ${match.text}`
      : "";

const CONTROL_LABEL = {
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
};

const NO_FIELDS: FilterField[] = [];

export interface SearchResultsProps {
  query: SearchQuery;
  /** Properties whose values are shown, too. */
  columns?: FilterField[];
  result: SearchResultPage;
  /** Other results are loading. */
  isLoading?: boolean;
  onChange: (patch: Partial<SearchQuery>) => void;
}

/**
 * The results of one kind. Code and name link to the entity; "Found in" names
 * the value with the words, unless another column shows them. The server sorts,
 * and sends the results page by page.
 */
export function SearchResults({
  query,
  columns: shownFields = NO_FIELDS,
  result: { kind, counts, rows },
  isLoading = false,
  onChange,
}: SearchResultsProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const total = counts[kind] ?? 0;
  const start = (query.page - 1) * SEARCH_PAGE_SIZE;

  const properties = useMemo(
    () =>
      shownFields.filter(
        // Of a linked object, only the permId is known here.
        ({ propertyType }) => propertyType?.dataType !== "OBJECT",
      ),
    [shownFields],
  );

  const data = useMemo(
    () =>
      rows.map((row) => ({
        permId: row.permId,
        href: entityHref(row.kind, row.permId),
        code: row.code,
        name: row.name ?? "",
        found: foundText(row),
        type: row.typeCode ?? "",
        place: row.place,
        modified: row.modificationDate.toISOString(),
        modifiedDay: formatDay(row.modificationDate, locale, timeZone),
        ...Object.fromEntries(
          properties.map(({ id, propertyType }) => [
            id,
            (propertyType &&
              formatPropertyValue(propertyType, row.values[propertyType.code], {
                locale,
                timeZone,
                objects: [],
              })) ??
              "",
          ]),
        ),
      })),
    [rows, properties, locale, timeZone],
  );

  const words = parseSearchWords(query.text);
  const propertyColumns = properties.map(({ id, label, form }) => ({
    key: id,
    label,
    minWidth: form === "text" ? 200 : 120,
  }));
  const columns = COLUMNS.toSpliced(2, 0, ...propertyColumns)
    .filter(
      ({ key }) =>
        FIXED_COLUMNS.includes(key) ||
        // The user chose it, so it must not be missing.
        query.columns.some((code) => key === `${PROPERTY_PREFIX}${code}`) ||
        data.some((row) => row[key as keyof (typeof data)[number]]),
    )
    .map((column) => ({
      ...column,
      sortable: sortFieldOf(column.key) !== undefined,
      highlight: NOT_HIGHLIGHTED.includes(column.key) ? undefined : words,
    }));

  if (total === 0)
    return (
      <Text role="status">
        Nothing found.{" "}
        <Text span inherit c="dimmed">
          {query.where !== null
            ? "Try to remove a condition, or to change one."
            : query.filters.length > 0
              ? "Every word and every filter has to match: try to remove one."
              : "Every word has to match: try fewer words, or only a part of one."}
        </Text>
      </Text>
    );

  return (
    <div>
      {/* The results of this page. */}
      <SortableTable
        data={data}
        columns={columns}
        rowKey="permId"
        showSearch={false}
        server={{
          sorting: { key: query.sort.field, descending: query.sort.descending },
          onSort: ({ key, descending }) => {
            const field = sortFieldOf(key);
            if (field) onChange({ kind, sort: { field, descending } });
          },
          onSearch: () => {},
          foundCount: total,
        }}
        emptyMessage="No more results"
        highlightOnHover
        aria-busy={isLoading}
        className={isLoading ? classes.pending : undefined}
      />
      {/* Which results these are, and the way to the others. */}
      <Group justify="space-between" mt="xs">
        <Text size="sm" c="dimmed" role="status">
          {rows.length > 0
            ? `${start + 1}–${start + rows.length} of ${total}`
            : `${total} in all`}
        </Text>
        {total > SEARCH_PAGE_SIZE && (
          <Pagination
            size="sm"
            total={Math.ceil(total / SEARCH_PAGE_SIZE)}
            value={query.page}
            onChange={(page) => onChange({ kind, page })}
            getControlProps={(control) => ({
              "aria-label": CONTROL_LABEL[control],
            })}
          />
        )}
      </Group>
    </div>
  );
}
