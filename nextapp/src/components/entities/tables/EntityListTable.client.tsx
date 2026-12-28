"use client";

import { Alert, Button, Group, Pagination, Text } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useRef } from "react";

import {
  LIST_PAGE_SIZE,
  LIST_SORT_FIELDS,
  type EntityListId,
  type EntityTableRow,
  type ListPage,
  type LoadEntityList,
} from "@/lib/entities/entityList";
import { requestEntityList } from "@/lib/entities/entityListRequests";
import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import classes from "./EntityListTable.module.css";
import { EntityTable } from "./EntityTable.client";
import {
  ENTITY_COLUMNS,
  useEntityTableData,
  type OwnerColumn,
} from "./entityTableData";
import { useEntityList } from "./useEntityList";

export interface EntityListTableProps {
  /** Which list the server shall search and sort. */
  list: EntityListId;
  /** What the page has loaded: the first rows, and how many there are. */
  firstPage: ListPage<EntityTableRow>;
  /** See `EntityTable`; objects in a project, or datasets of a collection. */
  ownerColumn?: OwnerColumn;
  /** Loads another page. */
  onLoad?: LoadEntityList;
}

const sortFieldOf = (key: string) =>
  LIST_SORT_FIELDS.find((field) => field === key);

const CONTROL_LABEL = {
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
};

/** A list with more rows than the page has loaded. */
function PagedTable({
  list,
  firstPage,
  ownerColumn,
  onLoad = requestEntityList,
}: EntityListTableProps) {
  const {
    rows,
    total,
    pending,
    error,
    retry,
    searchText,
    onSearch,
    sort,
    onSort,
    page,
    onPage,
  } = useEntityList(list, firstPage, onLoad);
  const data = useEntityTableData(error ? [] : rows);
  const top = useRef<HTMLDivElement>(null);

  // The same on every page, whether or not its rows have a value.
  const columns = ENTITY_COLUMNS.filter(({ key }) =>
    ["code", "name", "type", ownerColumn, "modified"].includes(key),
  ).map((column) => ({
    ...column,
    sortable: sortFieldOf(column.key) !== undefined,
  }));
  const start = (page - 1) * LIST_PAGE_SIZE;

  return (
    <div ref={top} className={classes.top}>
      {/* Search and rows of one page. */}
      <SortableTable
        data={data}
        columns={columns}
        rowKey="permId"
        searchPlaceholder={
          ownerColumn
            ? `Search by code, name, type, or ${ownerColumn}`
            : "Search by code, name, or type"
        }
        searchValue={searchText}
        server={{
          sorting: sort && { key: sort.field, descending: sort.descending },
          onSort: ({ key, descending }) => {
            const field = sortFieldOf(key);
            if (field) onSort({ field, descending });
          },
          onSearch,
          foundCount: error ? 0 : total,
        }}
        emptyMessage={error ? "No rows loaded" : undefined}
        highlightOnHover
        aria-busy={pending}
        className={pending ? classes.pending : undefined}
      />
      {/* The server did not answer. */}
      {error && (
        <Alert
          color="danger"
          role="alert"
          icon={<IconAlertCircle aria-hidden />}
          title="The rows could not be loaded"
          mt="xs"
        >
          <Group justify="space-between">
            {error}
            <Button size="xs" variant="default" onClick={retry}>
              Try again
            </Button>
          </Group>
        </Alert>
      )}
      {/* Which rows these are, and the way to the others. */}
      {!error && total > LIST_PAGE_SIZE && (
        <Group justify="space-between" mt="xs">
          <Text size="sm" c="dimmed">
            {`${start + 1}–${Math.min(start + LIST_PAGE_SIZE, total)} of ${total}`}
          </Text>
          <Pagination
            size="sm"
            total={Math.ceil(total / LIST_PAGE_SIZE)}
            value={page}
            onChange={(next) => {
              onPage(next);
              top.current?.scrollIntoView({ block: "start" });
            }}
            getControlProps={(control) => ({
              "aria-label": CONTROL_LABEL[control],
            })}
          />
        </Group>
      )}
    </div>
  );
}

/**
 * The objects or datasets that an entity page lists. If the page has loaded all
 * of them, this is an `EntityTable`. Otherwise the server sorts, searches, and
 * sends the rows page by page; it cannot sort by name.
 */
export function EntityListTable(props: EntityListTableProps) {
  const { firstPage, ownerColumn } = props;
  if (firstPage.total > firstPage.rows.length) return <PagedTable {...props} />;
  return (
    <EntityTable
      rows={firstPage.rows}
      ownerColumns={ownerColumn && [ownerColumn]}
    />
  );
}
