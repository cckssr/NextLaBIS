/** What a table cell can hold. */
export type CellValue = string | number | boolean;

/** A row of a table: its values by key. */
export type TableRow = Record<string, CellValue>;

export interface TableColumn {
  /** Key of the value in each row; the column sorts by it. */
  key: string;
  /**
   * Key of the text to show and search, when `key` holds a value that only
   * sorts well (e.g. an ISO date).
   */
  displayKey?: string;
  /** The search looks into it. @default true */
  searchable?: boolean;
}

/**
 * What a cell shows, and the search finds. React renders nothing for
 * booleans, so they are spelled out.
 */
export function cellText(
  row: TableRow,
  { key, displayKey = key }: TableColumn,
): string | number {
  const value = row[displayKey];
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return value;
}

/** Rows with the search text in any of the columns, in upper or lower case. */
export function filterRows<T extends TableRow>(
  rows: readonly T[],
  search: string,
  columns: readonly TableColumn[],
): T[] {
  const query = search.toLowerCase().trim();
  if (!query) return [...rows];
  const searched = columns.filter(({ searchable = true }) => searchable);
  return rows.filter((row) =>
    searched.some((column) =>
      String(cellText(row, column)).toLowerCase().includes(query),
    ),
  );
}

/**
 * Numbers and booleans compare by value, everything else as text: numbers
 * within it count as numbers ("QD_2" before "QD_10"), case does not matter.
 */
function compareCells(a: CellValue, b: CellValue): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean")
    return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

/** The rows sorted by the values under `key`; rows with equal ones keep their order. */
export function sortRows<T extends TableRow>(
  rows: readonly T[],
  key: string,
  descending = false,
): T[] {
  const direction = descending ? -1 : 1;
  return [...rows].sort(
    (a, b) => direction * compareCells(a[key] ?? "", b[key] ?? ""),
  );
}
