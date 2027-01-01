import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getPropertyTypeMock } from "@/lib/masterdata/mockProvider";
import { PropertyTypePage } from "./PropertyTypePage.client";

const meta = {
  title: "Settings/PropertyTypePage",
  component: PropertyTypePage,
  parameters: { nextjs: { appDirectory: true } },
  args: getPropertyTypeMock("QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT")!,
} satisfies Meta<typeof PropertyTypePage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** With the terms of its vocabulary. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Cyclohexane")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "QUANTUM_DOT_SAMPLE" }),
    ).toHaveAttribute("href", "/settings/object-types/QUANTUM_DOT_SAMPLE");
  },
};

/** In types of several kinds. */
export const UsedOften: Story = { args: getPropertyTypeMock("NAME")! };

/** Without a type, nobody can enter a value. */
export const Unused: Story = {
  args: { usedIn: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No type has this property.")).toBeVisible();
  },
};

/** An XML property with a schema, which openBIS checks. */
export const WithSchema: Story = {
  args: {
    propertyType: {
      code: "NOTES",
      label: "Notes",
      dataType: "XML",
      schema:
        '<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">\n  <xs:element name="notes" type="xs:string"/>\n</xs:schema>',
      metaData: { custom_widget: "Spreadsheet" },
      managedInternally: true,
    },
    usedIn: [],
  },
};

/** Property types of openBIS itself have no such buttons. */
export const Administrator: Story = {
  args: { canEdit: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible();
  },
};
