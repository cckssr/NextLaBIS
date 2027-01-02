import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { getEntityTypeMock } from "@/lib/masterdata/mockProvider";
import { getMockTypeGroups } from "@/lib/mocks/mockTypeGroups";
import { EntityTypePage } from "./EntityTypePage.client";

const xrd = getEntityTypeMock("OBJECT", "XRD")!;

const meta = {
  title: "Settings/EntityTypePage",
  component: EntityTypePage,
  parameters: { nextjs: { appDirectory: true } },
  args: { type: xrd, onSearchObjects: fn(async () => []) },
} satisfies Meta<typeof EntityTypePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: /^\d+ objects?$/ }),
    ).toHaveAttribute("href", "/search?kind=object&type=XRD");
  },
};

/** The form that the fields make ([#228](https://github.com/cckssr/NextLaBIS/issues/228)). */
export const Preview: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Preview" }));
    await expect(
      await canvas.findByRole("group", { name: "Properties" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("table")).toBeNull();
  },
};

/** Administrators of the server can change the fields. */
export const Administrator: Story = {
  args: { canEdit: true, groups: getMockTypeGroups() },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Edit properties" }),
    ).toHaveAttribute("href", "/settings/object-types/XRD/edit");
  },
};

/** E.g. a type of the ELN, which nobody uses yet. */
export const InternalAndUnused: Story = {
  args: {
    type: { ...xrd, description: undefined, isInternal: true, entityCount: 0 },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Internal")).toBeVisible();
    await expect(
      canvas.getByText(/No object you can see has this type/),
    ).toBeVisible();
  },
};

/** openBIS 7 keeps files of objects and collections in datasets nobody sees. */
export const FilesType: Story = {
  args: {
    canEdit: true,
    type: {
      ...xrd,
      kind: "DATASET",
      code: "FILES",
      description: undefined,
      generatedCodePrefix: undefined,
      isInternal: true,
      entityCount: 0,
      assignments: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/in hidden datasets/)).toBeVisible();
    await expect(
      canvas.queryByRole("link", { name: /properties$/ }),
    ).toBeNull();
  },
};

/** Properties that the type for files got elsewhere can be removed. */
export const FilesTypeWithProperties: Story = {
  args: {
    canEdit: true,
    type: {
      ...FilesType.args!.type!,
      assignments: xrd.assignments.slice(0, 2),
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Remove properties" }),
    ).toHaveAttribute("href", "/settings/dataset-types/FILES/edit");
  },
};

/** openBIS would delete them together with the type. */
export const WithLimitedPropertyTypes: Story = {
  args: {
    type: { ...xrd, limitedPropertyTypes: ["MEASURED_WITH", "REFERENCE"] },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "REFERENCE" }),
    ).toHaveAttribute("href", "/settings/property-types/REFERENCE");
  },
};

export const WithoutProperties: Story = {
  args: { type: { ...xrd, assignments: [] } },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
