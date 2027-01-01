import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { SortableTable, type ColumnDef } from "./SortableTable.client";
import { TextInput, Stack } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";

/**
 * A generic, reusable table component with search and sort capabilities.
 *
 * Features:
 * - Dynamically renders columns based on data structure
 * - Full-text search across all columns (case-insensitive)
 * - Click-to-sort with ascending/descending toggle
 * - Responsive layout with horizontal scroll
 * - Empty state with customizable message
 * - Flexible search input: built-in, custom component, or external
 *
 * ## Usage
 *
 * ```tsx
 * const users = [
 *   { id: 1, name: 'John', email: 'john@example.com' },
 *   { id: 2, name: 'Jane', email: 'jane@example.com' },
 * ];
 * const columns = [
 *   { key: 'name', label: 'Name' },
 *   { key: 'email', label: 'Email' },
 * ];
 * return <SortableTable data={users} columns={columns} rowKey="id" />;
 * ```
 */
const meta: Meta<typeof SortableTable> = {
  title: "Shared/SortableTable",
  component: SortableTable,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A generic table component with built-in search and sort functionality. Customize the search input position or provide your own.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

// ============================================================================
// Example Data
// ============================================================================

const users = [
  {
    id: 1,
    name: "Athena Weissnat",
    email: "elouise@yahoo.com",
    company: "Little - Rippin",
  },
  {
    id: 2,
    name: "Deangelo Runolfsson",
    email: "kadin@yahoo.com",
    company: "Greenfelder",
  },
  {
    id: 3,
    name: "Danny Carter",
    email: "marina@hotmail.com",
    company: "Kohler and Sons",
  },
  {
    id: 4,
    name: "Trace Tremblay",
    email: "antonina@yahoo.com",
    company: "Crona, Aufderhar",
  },
  {
    id: 5,
    name: "Derek Dibbert",
    email: "abagail@hotmail.com",
    company: "Gottlieb LLC",
  },
];

const userColumns: ColumnDef[] = [
  { key: "name", label: "Name", sortable: true },
  { key: "email", label: "Email", sortable: true },
  { key: "company", label: "Company", sortable: true },
];

// ============================================================================
// Stories
// ============================================================================

/**
 * Default story with built-in search input positioned inside the table.
 */
export const Default: Story = {
  args: {
    data: users,
    columns: userColumns,
    searchPlaceholder: "Search users...",
    rowKey: "id",
  },
};

/** Screen readers learn the sorted column and the number of matches. */
export const SortedAndSearched: Story = {
  args: Default.args,
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByRole("columnheader", { name: "Name" });
    await expect(name).not.toHaveAttribute("aria-sort");
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(name).toHaveAttribute("aria-sort", "ascending");
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(name).toHaveAttribute("aria-sort", "descending");
    await userEvent.click(canvas.getByRole("button", { name: "Email" }));
    await expect(name).not.toHaveAttribute("aria-sort");

    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await userEvent.type(canvas.getByRole("textbox"), "hotmail");
    await expect(canvas.getByRole("status")).toHaveTextContent("2 rows found");
  },
};

/** The words of a search, in the columns that name them. */
export const Highlighted: Story = {
  args: {
    data: users,
    columns: [
      { key: "name", label: "Name", highlight: ["athena"] },
      { key: "company", label: "Company" },
    ],
    rowKey: "id",
    showSearch: false,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Athena")).toBeVisible();
  },
};

/**
 * Table without any search input visible.
 * Use this when you want to provide search from an external component.
 */
export const NoSearch: Story = {
  args: {
    data: users,
    columns: userColumns,
    showSearch: false,
    rowKey: "id",
  },
};

/**
 * Table with a custom search input positioned above the table in a separate Stack.
 * This demonstrates how to control the search input placement independently.
 */
export const CustomSearchPosition: Story = {
  render: () => {
    const [search, setSearch] = useState("");

    // You would need to filter the data based on search state here
    // For this story, we're just showing the positioning

    return (
      <Stack gap="md">
        <TextInput
          placeholder="Search anywhere above the table..."
          leftSection={<IconSearch size={16} stroke={1.5} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
        />
        <SortableTable
          showSearch={false}
          data={users}
          columns={userColumns}
          rowKey="id"
        />
      </Stack>
    );
  },
};

/**
 * Table with a custom search input component passed as a prop.
 * The search input is rendered inside the table's ScrollArea.
 */
export const CustomSearchComponent: Story = {
  render: () => {
    const [search, setSearch] = useState("");

    const customSearchInput = (
      <TextInput
        placeholder="Custom search with icon..."
        mb="md"
        leftSection={<IconSearch size={16} stroke={1.5} />}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
        style={{ borderColor: "var(--mantine-color-blue-5)" }}
      />
    );

    return (
      <SortableTable
        data={users}
        columns={userColumns}
        searchInput={customSearchInput}
        rowKey="id"
      />
    );
  },
};

/**
 * Reproduces issue #602: boolean cells rendered empty. They read "Yes"/"No",
 * and the search matches that text.
 */
export const BooleanColumn: Story = {
  args: {
    data: users.slice(0, 3).map((user, i) => ({
      id: user.id,
      name: user.name,
      active: i !== 1,
    })),
    columns: [
      { key: "name", label: "Name" },
      { key: "active", label: "Active" },
    ],
    rowKey: "id",
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole("cell", { name: "Yes" })).toHaveLength(2);
    await expect(canvas.getByRole("cell", { name: "No" })).toBeVisible();

    await userEvent.type(canvas.getByRole("textbox"), "yes");
    await expect(canvas.getAllByRole("row")).toHaveLength(3); // header + 2
  },
};

/** `linkKey` names the field that holds the target of the link. */
export const LinkColumn: Story = {
  args: {
    data: users.map((user) => ({ ...user, href: `/user/${user.id}` })),
    columns: [{ key: "name", label: "Name", linkKey: "href" }, userColumns[1]],
    rowKey: "id",
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Danny Carter" }),
    ).toHaveAttribute("href", "/user/3");
  },
};

/**
 * `displayKey` names the field with the text to show and search, when another
 * value sorts better.
 */
export const DisplayColumn: Story = {
  args: {
    data: [
      { id: 1, day: "2024-12-10", shown: "10.12.2024" },
      { id: 2, day: "2023-12-24", shown: "24.12.2023" },
    ],
    columns: [{ key: "day", label: "Day", displayKey: "shown" }],
    rowKey: "id",
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Day" }));
    await expect(
      canvas.getAllByRole("cell").map((cell) => cell.textContent),
    ).toEqual(["24.12.2023", "10.12.2024"]);
    await userEvent.type(canvas.getByRole("textbox"), "24.12");
    await expect(canvas.getAllByRole("cell")).toHaveLength(1);
  },
};

/**
 * Empty state demonstration.
 */
/**
 * `render` replaces what a cell shows, `firstKey` keeps some rows on top,
 * `hiddenLabel` leaves the heading to screen readers, and `sticky` keeps the
 * column in view on narrow screens.
 */
export const RenderedCells: Story = {
  args: {
    data: [
      { id: "1", name: "a.csv", isFolder: false, menu: "" },
      { id: "2", name: "spectra", isFolder: true, menu: "" },
      { id: "3", name: "b.csv", isFolder: false, menu: "" },
    ],
    columns: [
      { key: "name", label: "Name" },
      {
        key: "menu",
        label: "Actions",
        hiddenLabel: true,
        sticky: true,
        sortable: false,
        render: ({ name }) => <button type="button">Delete {name}</button>,
      },
    ],
    rowKey: "id",
    firstKey: "isFolder",
  },
  play: async ({ canvas, userEvent }) => {
    const names = () =>
      canvas
        .getAllByRole("button", { name: /^Delete/ })
        .map(({ textContent }) => textContent?.slice(7));
    await expect(names()).toEqual(["spectra", "a.csv", "b.csv"]);
    const sort = canvas.getByRole("button", { name: "Name" });
    await userEvent.click(sort);
    await userEvent.click(sort);
    await expect(names()).toEqual(["spectra", "b.csv", "a.csv"]);
  },
};

/** With `pageSize`; a search or another order starts at the first page again. */
export const Paged: Story = {
  args: {
    data: Array.from({ length: 25 }, (_, index) => ({
      name: `Sample ${index + 1}`,
    })),
    columns: [{ key: "name", label: "Name" }],
    pageSize: 10,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "3" }));
    await expect(canvas.getByText("21–25 of 25")).toBeVisible();
    await expect(canvas.getAllByRole("row")).toHaveLength(6);
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(canvas.getByText("1–10 of 25")).toBeVisible();
    await userEvent.type(canvas.getByRole("textbox"), "sample 2");
    await expect(canvas.getAllByRole("row")).toHaveLength(8);
    await expect(
      canvas.queryByRole("button", { name: "Next page" }),
    ).toBeNull();
  },
};

export const EmptyState: Story = {
  args: {
    data: [],
    columns: userColumns,
    emptyMessage: "No users found",
    rowKey: "id",
  },
};
