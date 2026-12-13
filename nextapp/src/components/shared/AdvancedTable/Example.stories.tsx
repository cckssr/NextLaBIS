import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import EmployeeTableExample from "./Example.client";

/**
 * Demo of AdvancedTable with the employee fixtures from makeData.ts.
 * Rendered by the development page at /advancedTable.
 */
const meta = {
  title: "Shared/AdvancedTable/Example",
  component: EmployeeTableExample,
} satisfies Meta<typeof EmployeeTableExample>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
