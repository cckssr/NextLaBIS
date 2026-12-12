import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { spaceOverviewMock } from "../../../lib/mocks/mockSpace";
import { formatUserName } from "../../../lib/utils/userFunctions";
import AdvancedTable from "./Table.client";
import { data as employees } from "./makeData";

const projectRows = spaceOverviewMock
  .flatMap((overview) => overview.projects)
  .map((project) => ({
    code: project.code,
    description: project.description ?? "",
    collections: project.numberOfCollections,
    objects: project.numberOfObjects,
    registratedBy: formatUserName(project.registratedBy),
  }));

const projectColumns = [
  { key: "code", label: "Code" },
  { key: "description", label: "Description", minWidth: 260 },
  { key: "collections", label: "Collections" },
  { key: "objects", label: "Objects" },
  { key: "registratedBy", label: "Registrated By" },
];

const employeeRows = employees.map((employee) => ({
  email: employee.email,
  name: `${employee.firstName} ${employee.lastName}`,
  jobTitle: employee.jobTitle,
  salary: employee.salary,
}));

const meta = {
  title: "Shared/AdvancedTable/Table",
  component: AdvancedTable,
  args: {
    data: projectRows,
    columns: projectColumns,
    searchPlaceholder: "Search projects",
    rowKey: "code",
  },
} satisfies Meta<typeof AdvancedTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Falls back to the "Search" placeholder when none is given. */
export const DefaultPlaceholder: Story = {
  args: { searchPlaceholder: undefined },
};

export const WithoutSearch: Story = {
  args: { showSearch: false },
};

export const Empty: Story = {
  args: { data: [] },
};

/** Every column except "Code" opts out of sorting. */
export const PartiallySortable: Story = {
  args: {
    columns: projectColumns.map((column) => ({
      ...column,
      sortable: column.key === "code",
    })),
  },
};

export const ManyRows: Story = {
  args: {
    data: employeeRows,
    columns: [
      { key: "name", label: "Name", minWidth: 220 },
      { key: "email", label: "Email", minWidth: 260 },
      { key: "jobTitle", label: "Job Title", minWidth: 240 },
      { key: "salary", label: "Salary", minWidth: 130 },
    ],
    searchPlaceholder: "Search employees",
    rowKey: "email",
  },
};

export const LongText: Story = {
  args: {
    data: [
      {
        ...projectRows[0],
        description:
          "This description is intentionally long to check how the table handles overflowing cell content. ".repeat(
            5,
          ),
      },
      ...projectRows.slice(1),
    ],
  },
};
