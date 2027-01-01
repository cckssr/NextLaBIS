import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getPropertyTypesMock } from "@/lib/masterdata/mockProvider";
import { PropertyTypeList } from "./PropertyTypeList.client";

const withQuery = (query: Record<string, string>) => ({
  nextjs: { appDirectory: true, navigation: { query } },
});

const meta = {
  title: "Settings/PropertyTypeList",
  component: PropertyTypeList,
  parameters: withQuery({}),
  args: { types: getPropertyTypesMock() },
} satisfies Meta<typeof PropertyTypeList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The filters come from the address, so the way back keeps them. */
export const Filtered: Story = {
  parameters: withQuery({ type: "REAL", q: "size" }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("searchbox")).toHaveValue("size");
    await expect(
      canvas.getByRole("combobox", { name: "Data type" }),
    ).toHaveValue("REAL");
    await expect(
      canvas.getByRole("link", { name: /^Particle size/ }),
    ).toBeVisible();
    await expect(canvas.queryByText("BOOLEAN")).toBeNull();
  },
};

/** What an administrator can tidy up. */
export const Unused: Story = {
  parameters: withQuery({ show: "unused" }),
  args: {
    types: getPropertyTypesMock()
      .slice(0, 6)
      .map((type, index) => ({ ...type, usageCount: index % 2 })),
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("3 property types")).toBeVisible();
  },
};

/** As many as on a large server. */
export const Many: Story = {
  args: {
    types: Array.from({ length: 1000 }, (_, index) => ({
      code: `GROUP_${index % 40}.PROPERTY_${index}`,
      label: `Property ${index}`,
      dataType: "VARCHAR",
      multiValue: false,
      isInternal: false,
      usageCount: index % 7,
    })),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1000 property types")).toBeVisible();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const Administrator: Story = {
  args: { canManage: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "New property type" }),
    ).toBeVisible();
  },
};
