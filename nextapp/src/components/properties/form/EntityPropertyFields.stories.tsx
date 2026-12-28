import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import {
  objectDetailAssignments,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import { propertySectionId } from "@/lib/properties/form/formSections";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityPropertyFields } from "./EntityPropertyFields.client";

/**
 * Behaviour while editing, saving and with drafts is shown in
 * [Properties/Form/EntityPropertyForm](?path=/docs/properties-form-entitypropertyform--docs),
 * which adds the button and the bar.
 */
const meta = {
  title: "Properties/Form/EntityPropertyFields",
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

const STORED_SIZE = objectDetailMock.properties[
  "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM"
] as string;

/** An old value from the history starts editing as an unsaved change. */
export const WithProposal: Story = {
  args: {
    proposals: [
      {
        code: "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM",
        value: "3.7",
        objects: [],
      },
    ],
  },
  play: async ({ canvas }) => {
    const input = await canvas.findByRole("textbox", {
      name: /^Particle size/,
    });
    await expect(input).toHaveValue("3.7");
    await waitFor(() => expect(input).toHaveFocus());
    await expect(input.closest("[data-changed]")).toHaveTextContent(
      `Was: ${Number(STORED_SIZE)}`,
    );
  },
};

/** Several old values at once; the first one gets the focus. */
export const WithProposals: Story = {
  args: {
    proposals: [
      ...(WithProposal.args?.proposals ?? []),
      { code: "QUANTUM_DOT_SAMPLE.BATCH_NUMBER", value: "B0", objects: [] },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const size = await canvas.findByRole("textbox", { name: /^Particle size/ });
    await expect(size).toHaveValue("3.7");
    await expect(canvas.getByLabelText(/^Batch number/)).toHaveValue("B0");
    await expect(canvasElement.querySelectorAll("[data-changed]")).toHaveLength(
      2,
    );
    await waitFor(() => expect(size).toHaveFocus());
  },
};

/** The list of terms stays closed, so it does not cover the fields around it. */
export const WithProposedTerm: Story = {
  args: {
    proposals: [
      {
        code: "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT",
        value: "CYCLOHEXANE",
        objects: [],
      },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const input = await canvas.findByRole("combobox", {
      name: /^Storage solvent/,
    });
    await waitFor(() => expect(input).toHaveFocus());
    await expect(input).toHaveValue("Cyclohexane");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));
  },
};

/** A frozen entity stays as it is. */
export const ProposalWhenFrozen: Story = {
  args: WithProposal.args,
  render: (args) => (
    <EntityEditProvider frozen onSave={async () => ({ ok: true })}>
      <EntityPropertyFields {...args} />
    </EntityEditProvider>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvasElement.querySelector("[data-changed]")).toBeNull();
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

/**
 * View mode leaves out empty fields, and sections with nothing else. A button
 * shows them. Edit mode always has all fields.
 */
export const EmptyFields: Story = {
  args: {
    properties: {
      ...objectDetailMock.properties,
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": null,
      "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT": null,
      "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": "",
      "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": undefined,
    },
  },
  render: (args) => (
    <>
      <EntityEditButton />
      <EntityPropertyFields {...args} />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    const storage = () => canvas.queryByRole("heading", { name: "Storage" });
    const score = () => canvas.queryByText("Quality score");
    await expect(storage()).toBeNull();
    await expect(score()).toBeNull();

    await userEvent.click(
      canvas.getByRole("button", { name: "Show 4 empty fields" }),
    );
    await expect(storage()).toBeVisible();
    await expect(score()).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Hide empty fields" }),
    );
    await expect(storage()).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(storage()).toBeVisible();
    await expect(canvas.getByLabelText(/^Quality score/)).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /empty field/ }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(storage()).toBeNull();
  },
};

/** A new object, or one whose type got its properties later. */
export const NoValues: Story = {
  args: { properties: {} },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No property has a value.")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /^Show \d+ empty fields$/ }),
    ).toBeVisible();
  },
};

/** The entity type has no properties assigned. */
export const NoProperties: Story = {
  args: { assignments: [], properties: {} },
};

/** Before the entity exists, only a value to start with counts as changed. */
export const NewEntity: Story = {
  args: {
    isNew: true,
    properties: { "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": "QD_B1_001" },
  },
  decorators: [
    (Story) => (
      <EntityEditProvider
        initialMode="edit"
        onSave={async () => ({ ok: true })}
      >
        <Story />
      </EntityEditProvider>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Batch number/), "B2");
    await expect(canvas.queryByText(/^Was/)).toBeNull();
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "b");
    await expect(canvas.getByText(/^Was/)).toHaveTextContent("QD_B1_001");
  },
};
