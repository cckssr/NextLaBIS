import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  objectDetailAssignments,
  objectDetailMock,
} from "../../../lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "../../../lib/mocks/mockObjectReferences";
import { propertySectionId } from "../../../lib/properties/formSections";
import { EntityEditProvider } from "../../shared/EntityEdit/EntityEditProvider.client";
import { EntityPropertyFields } from "./EntityPropertyFields.client";

/**
 * Behaviour while editing, saving and with drafts is shown in
 * [Properties/EntityPropertyForm](?path=/docs/properties-entitypropertyform--docs),
 * which adds the button and the bar.
 */
const meta = {
  title: "Properties/EntityPropertyFields",
  component: EntityPropertyFields,
  args: {
    assignments: objectDetailAssignments,
    properties: objectDetailMock.properties,
    objects: mockReferenceObjects,
  },
  decorators: [
    (Story) => (
      <EntityEditProvider onSave={async () => ({ ok: true })}>
        <Story />
      </EntityEditProvider>
    ),
  ],
} satisfies Meta<typeof EntityPropertyFields>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fields start at the edge of the form. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const left = (element: Element) => element.getBoundingClientRect().left;
    await expect(left(canvas.getByRole("heading", { name: "General" }))).toBe(
      left(canvas.getByRole("group", { name: "Properties" })),
    );
  },
};

/** Links can lead to a section, e.g. from the navigation of the page. */
export const WithAnchors: Story = {
  args: { anchorPrefix: "properties" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Storage" }),
    ).toHaveAttribute("id", propertySectionId("properties", "Storage"));
  },
};

/** The entity type has no properties assigned. */
export const NoProperties: Story = {
  args: { assignments: [], properties: {} },
};
