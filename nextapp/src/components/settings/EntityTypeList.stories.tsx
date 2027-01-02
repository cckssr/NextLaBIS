import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getEntityTypesMock } from "@/lib/masterdata/mockProvider";
import { getMockTypeGroups } from "@/lib/mocks/mockTypeGroups";
import { EntityTypeList } from "./EntityTypeList.client";

const meta = {
  title: "Settings/EntityTypeList",
  component: EntityTypeList,
  parameters: { nextjs: { appDirectory: true } },
  args: { kind: "OBJECT", types: getEntityTypesMock("OBJECT") },
} satisfies Meta<typeof EntityTypeList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "XRD" })).toHaveAttribute(
      "href",
      "/settings/object-types/XRD",
    );
  },
};

/** The filter comes from the address, so the way back keeps it. */
export const Filtered: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { query: { q: "x-ray xrd" } } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("searchbox")).toHaveValue("x-ray xrd");
    await expect(await canvas.findByText("1 type")).toBeVisible();
  },
};

/** openBIS 7 marks its own types, which can be left out. */
export const WithInternal: Story = {
  args: {
    types: [
      {
        code: "ENTRY",
        description: "Notebook entry",
        fieldCount: 4,
        isInternal: true,
      },
      { code: "XRD", fieldCount: 21, isInternal: false },
    ],
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Which types" }),
    ).toHaveValue("All");
  },
};

export const DatasetTypes: Story = {
  args: { kind: "DATASET", types: getEntityTypesMock("DATASET") },
};

export const NothingFound: Story = {
  args: { types: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No type matches the filter")).toBeVisible();
  },
};

export const Administrator: Story = {
  args: { canManage: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "New type" }),
    ).toBeVisible();
  },
};

/** An old link must not look as if the group had all types. */
export const GroupIsGone: Story = {
  args: { groups: getMockTypeGroups() },
  parameters: {
    nextjs: { appDirectory: true, navigation: { query: { group: "GONE" } } },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/There is no type group GONE any more/),
    ).toBeVisible();
  },
};

/** openBIS 7 can have groups of object types; the address names the chosen one. */
export const OfOneGroup: Story = {
  args: { groups: getMockTypeGroups() },
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { query: { group: "ELECTRIC_AND_MAGNETIC" } },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 types")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Type groups" }),
    ).toHaveAttribute("href", "/settings/object-types/groups");
  },
};
