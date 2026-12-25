import { Box } from "@mantine/core";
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

function fieldBox(canvasElement: HTMLElement, code: string) {
  const field = canvasElement.querySelector(
    `[data-property="QUANTUM_DOT_SAMPLE.${code}"]`,
  );
  if (!field) throw new Error(`No field ${code}`);
  return field.getBoundingClientRect();
}

const threeColumns: Story["decorators"] = [
  (Story) => (
    <Box w={936}>
      <Story />
    </Box>
  ),
];

/**
 * Low blocks fit next to other fields, and long values take the columns that
 * a row has left. The order of the fields stays.
 */
export const FilledRows: Story = {
  decorators: threeColumns,
  play: async ({ canvasElement }) => {
    const box = (code: string) => fieldBox(canvasElement, code);
    const form = box("DETECTOR_CHANNELS").left + 936;

    const json = box("MEASUREMENT_SETTINGS");
    await expect(json.top).toBe(box("DETECTOR_CHANNELS").top);
    await expect(Math.round(json.right)).toBe(Math.round(form));

    const xml = box("SPECTRUM_TABLE");
    const operator = box("TEM_OPERATOR");
    await expect(operator.top).toBe(xml.top);
    await expect(Math.round(operator.left - xml.right)).toBe(16);
    await expect(Math.round(operator.right)).toBe(Math.round(form));

    // The code block is as wide as its field.
    const block = canvasElement.querySelector("[data-xml-source]");
    await expect(block?.getBoundingClientRect().right).toBe(xml.right);
  },
};

/** A block that would get high in one column takes the full width. */
export const LongNotes: Story = {
  args: {
    properties: {
      ...objectDetailMock.properties,
      "QUANTUM_DOT_SAMPLE.PREPARATION_NOTES": Array.from(
        { length: 12 },
        (_, i) => `Step ${i + 1}: heat to ${200 + 10 * i} °C and stir.`,
      ).join("\n"),
    },
  },
  decorators: threeColumns,
  play: async ({ canvasElement }) => {
    const notes = fieldBox(canvasElement, "PREPARATION_NOTES");
    await expect(Math.round(notes.width)).toBe(936);
    // The URL does not fit into its column, so it takes the free one, too.
    await expect(
      Math.round(fieldBox(canvasElement, "PROTOCOL_URL").right),
    ).toBe(Math.round(notes.right));
  },
};

/** The entity type has no properties assigned. */
export const NoProperties: Story = {
  args: { assignments: [], properties: {} },
};
