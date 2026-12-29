import { Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { objectDetailAssignments } from "@/lib/mocks/mockObjectDetail";
import {
  groupBySection,
  propertySectionId,
} from "@/lib/properties/form/formSections";
import { PropertySections } from "./PropertySections.client";

/**
 * Used by
 * [Properties/Form/EntityPropertyFields](?path=/docs/properties-form-entitypropertyfields--docs)
 * and [Entities/History/StateProperties](?path=/docs/entities-history-stateproperties--docs).
 */
const meta = {
  title: "Properties/Form/PropertySections",
  component: PropertySections,
  args: {
    sections: groupBySection(objectDetailAssignments),
    idPrefix: "story",
    renderFields: (assignments) => (
      <Text size="sm">
        {assignments.map((a) => a.propertyType.label).join(", ")}
      </Text>
    ),
  },
} satisfies Meta<typeof PropertySections>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A heading closes its section. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Storage" });
    await expect(canvas.getByText(/^Storage solvent/)).toBeVisible();
    await userEvent.click(toggle);
    await expect(canvas.getByText(/^Storage solvent/)).not.toBeVisible();
  },
};

/** Links can lead to a section. */
export const WithAnchors: Story = {
  args: { anchorPrefix: "properties" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Storage" }),
    ).toHaveAttribute("id", propertySectionId("properties", "Storage"));
  },
};

/** Properties without a section have no heading. */
export const WithoutSection: Story = {
  args: {
    sections: groupBySection(
      objectDetailAssignments.slice(0, 4).map((a) => ({
        ...a,
        section: undefined,
      })),
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading")).toBeNull();
  },
};
