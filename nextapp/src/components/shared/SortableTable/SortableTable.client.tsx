"use client";

import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconSelector,
} from "@tabler/icons-react";
import Link from "next/link";
import {
  Anchor,
  Center,
  Group,
  Highlight,
  ScrollArea,
  Table,
  Text,
  TextInput,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import {
  cellText,
  filterRows,
  sortRows,
  type TableColumn,
  type TableRow,
} from "@/lib/utils/tableRows";
import { formatCount } from "@/lib/utils/pluralize";
import classes from "./SortableTable.module.css";
import { TablePager } from "./TablePager.client";

export interface ColumnDef extends TableColumn {
  /** Column heading. */
  label: string;
  /** @default true */
  sortable?: boolean;
  /** Key of a URL in each row; the cell links to it, unless it is empty. */
  linkKey?: string;
  /**
   * Replaces what the cell shows, e.g. by a button. Sorting and the search
   * still use the value.
   */
  render?: (row: TableRow) => ReactNode;
  /** Shown instead of the label in the heading, e.g. a checkbox for all rows. */
  heading?: ReactNode;
  /** The heading is only for screen readers. @default false */
  hiddenLabel?: boolean;
  /** Stays at the right edge when the table scrolls. @default false */
  sticky?: boolean;
  /** Words to set in bold in the cells. */
  highlight?: string[];
  /** CSS width; without it, the content decides. */
  width?: string | number;
  /** Keeps the sort icon next to the heading. @default "120px" */
  minWidth?: string | number;
}

/** The rows are only a part of a longer list, which the server sorts and searches. */
export interface ServerTable {
  /** Column and direction the rows have already. */
  sorting: { key: string; descending: boolean } | null;
  onSort: (sorting: { key: string; descending: boolean }) => void;
  onSearch: (text: string) => void;
  /** How many rows match on the server. */
  foundCount: number;
}

/** Also takes the props of a Mantine `Table`, e.g. `striped`. */
interface SortableTableProps<T extends TableRow> {
  data: T[];
  columns: ColumnDef[];
  /** Placeholder and accessible name of the search field. */
  searchPlaceholder?: string;
  /** Shown when no row matches the search. */
  emptyMessage?: string;
  /** Key of a value that identifies a row; the first column without it. */
  rowKey?: keyof T;
  /** Rows with `true` under this key stay above the others. */
  firstKey?: keyof T;
  /** Attributes of a row, e.g. what can be dropped on it. */
  rowProps?: (row: T) => Record<string, string> | undefined;
  /** Replaces the table's own search field. */
  searchInput?: ReactNode;
  /** Shows the table's own search field. */
  showSearch?: boolean;
  /** Search text from outside, e.g. from `searchInput`. */
  searchValue?: string;
  /** Shows the rows in pages of this size. */
  pageSize?: number;
  /** Names the list: with another one, the first page is shown again. */
  listKey?: string;
  /** Leaves sorting and searching to the server; goes with `searchValue`. */
  server?: ServerTable;
}

const DEFAULT_MIN_WIDTH = "120px";

function columnWidth({ width, minWidth }: ColumnDef): CSSProperties {
  return { width, minWidth: minWidth || DEFAULT_MIN_WIDTH };
}

interface CellLinkProps {
  href: string;
  children: ReactNode;
}

function CellLink({ href, children }: CellLinkProps) {
  return (
    <Anchor component={Link} href={href} inherit fw={500}>
      {children}
    </Anchor>
  );
}

interface ThProps {
  children: ReactNode;
  /** The rows are sorted by this column. */
  sorted: boolean;
  /** Sorted in descending order. */
  reversed: boolean;
  sortable: boolean;
  onSort: () => void;
  style?: CSSProperties;
}

/** The text of a cell, with the words of its column in bold. */
function CellText({ row, column }: { row: TableRow; column: ColumnDef }) {
  const text = cellText(row, column);
  if (!column.highlight?.length || text === undefined) return text;
  return (
    <Highlight
      component="span"
      inherit
      highlight={column.highlight}
      highlightStyles={{
        background: "none",
        color: "inherit",
        fontWeight: 700,
      }}
    >
      {String(text)}
    </Highlight>
  );
}

/** Column heading; a click sorts by it, and its icon shows the direction. */
function Th({ children, reversed, sorted, sortable, onSort, style }: ThProps) {
  const Icon = sorted
    ? reversed
      ? IconChevronUp
      : IconChevronDown
    : IconSelector;

  if (!sortable) {
    return (
      <Table.Th className={classes.th} style={style}>
        <Text component="div" fw={500} fz="sm" px="md" py="xs">
          {children}
        </Text>
      </Table.Th>
    );
  }

  return (
    <Table.Th
      className={classes.th}
      style={style}
      aria-sort={sorted ? (reversed ? "descending" : "ascending") : undefined}
    >
      <UnstyledButton onClick={onSort} className={classes.control}>
        <Group justify="space-between" wrap="nowrap">
          <Text fw={500} fz="sm">
            {children}
          </Text>
          <Center className={classes.icon}>
            <Icon size={16} stroke={1.5} aria-hidden />
          </Center>
        </Group>
      </UnstyledButton>
    </Table.Th>
  );
}

/**
 * Table that sorts by a click on a column heading and searches all columns.
 * It scrolls sideways when its columns do not fit. The rows hold plain
 * values; `displayKey` and `linkKey` of a column say how to show them.
 *
 * ```tsx
 * <SortableTable
 *   data={[{ id: 1, name: "Ada", email: "ada@example.com" }]}
 *   columns={[
 *     { key: "name", label: "Name" },
 *     { key: "email", label: "Email" },
 *   ]}
 *   rowKey="id"
 * />
 * ```
 */
export function SortableTable<T extends TableRow>({
  data,
  columns,
  searchPlaceholder = "Search by any field",
  emptyMessage = "Nothing found",
  rowKey,
  firstKey,
  rowProps,
  searchInput,
  showSearch = true,
  searchValue,
  pageSize = Infinity,
  listKey = "",
  server,
  ...tableProps
}: SortableTableProps<T> & ComponentProps<typeof Table>) {
  const isControlledSearch = searchValue !== undefined;
  const resolvedRowKey = rowKey ?? (columns[0]?.key as keyof T | undefined);
  const [internalSearch, setInternalSearch] = useState("");
  const [internalSorting, setInternalSorting] =
    useState<ServerTable["sorting"]>(null);
  const sorting = server ? server.sorting : internalSorting;

  const currentSearch = searchValue ?? internalSearch;

  const isSorted = server !== undefined;
  const visibleRows = useMemo(() => {
    if (isSorted) return data;
    const found = filterRows(data, currentSearch, columns);
    const sorted = sorting
      ? sortRows(found, sorting.key, sorting.descending)
      : found;
    return firstKey ? sortRows(sorted, String(firstKey), true) : sorted;
  }, [data, isSorted, sorting, currentSearch, columns, firstKey]);

  // The page belongs to these rows in this order.
  const pageKey = JSON.stringify([listKey, currentSearch, sorting]);
  const [chosenPage, setChosenPage] = useState({ key: pageKey, page: 1 });
  const top = useRef<HTMLDivElement>(null);
  const isPaged = visibleRows.length > pageSize;
  const page =
    isPaged && chosenPage.key === pageKey
      ? Math.min(chosenPage.page, Math.ceil(visibleRows.length / pageSize))
      : 1;
  const pageRows = isPaged
    ? visibleRows.slice((page - 1) * pageSize, page * pageSize)
    : visibleRows;

  const sortByColumn = (key: string) =>
    (server?.onSort ?? setInternalSorting)({
      key,
      descending: key === sorting?.key && !sorting.descending,
    });

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.currentTarget;
    if (server) server.onSearch(value);
    else if (!isControlledSearch) setInternalSearch(value);
  };

  const rows = pageRows.map((row, index) => (
    <Table.Tr
      key={
        resolvedRowKey ? String(row[resolvedRowKey] ?? index) : String(index)
      }
      {...rowProps?.(row)}
    >
      {columns.map((col) => (
        <Table.Td
          key={col.key}
          className={col.sticky ? classes.sticky : undefined}
          style={columnWidth(col)}
        >
          {col.render ? (
            col.render(row)
          ) : col.linkKey && row[col.linkKey] && cellText(row, col) ? (
            <CellLink href={String(row[col.linkKey])}>
              <CellText row={row} column={col} />
            </CellLink>
          ) : (
            <CellText row={row} column={col} />
          )}
        </Table.Td>
      ))}
    </Table.Tr>
  ));

  return (
    <div ref={top} className={classes.top}>
      {/* Search field: the table's own, or one passed in. */}
      {searchInput ? (
        searchInput
      ) : showSearch ? (
        <TextInput
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          mb="md"
          leftSection={<IconSearch size={16} stroke={1.5} />}
          value={currentSearch}
          onChange={handleSearchChange}
          readOnly={isControlledSearch && !server}
        />
      ) : null}
      {/* What the search found, for screen readers. */}
      <VisuallyHidden role="status">
        {currentSearch.trim()
          ? formatCount(
              server?.foundCount ?? visibleRows.length,
              "row found",
              "rows found",
            )
          : ""}
      </VisuallyHidden>
      <ScrollArea>
        <Table
          horizontalSpacing="md"
          verticalSpacing="xs"
          layout="auto"
          {...tableProps}
        >
          {/* Column headings; a click sorts by the column. */}
          <Table.Thead>
            <Table.Tr>
              {columns.map((col) => (
                <Th
                  key={col.key}
                  sorted={sorting?.key === col.key}
                  reversed={sorting?.descending ?? false}
                  sortable={col.sortable !== false}
                  onSort={() => sortByColumn(col.key)}
                  style={columnWidth(col)}
                >
                  {col.heading ??
                    (col.hiddenLabel ? (
                      <VisuallyHidden>{col.label}</VisuallyHidden>
                    ) : (
                      col.label
                    ))}
                </Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          {/* Rows that match the search, or a message. */}
          <Table.Tbody>
            {rows.length > 0 ? (
              rows
            ) : (
              <Table.Tr>
                <Table.Td colSpan={columns.length}>
                  <Text fw={500} ta="center">
                    {emptyMessage}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </ScrollArea>
      {/* Which rows these are, and the way to the others. */}
      {isPaged && (
        <TablePager
          page={page}
          pageSize={pageSize}
          total={visibleRows.length}
          onPage={(next) => {
            setChosenPage({ key: pageKey, page: next });
            top.current?.scrollIntoView({ block: "start" });
          }}
        />
      )}
    </div>
  );
}
