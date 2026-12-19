import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { expect } from "storybook/test";

import {
  materialReferenceInvalidValues,
  materialReferenceLongValues,
  materialReferenceValues,
} from "../../lib/mocks/mockObjectReferences";
import { mockPropertyTypes } from "../../lib/mocks/mockPropertyTypes";
import { rawToFieldState } from "../../lib/properties/fieldState";
import { materialCodec } from "../../lib/properties/materialReference";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../lib/properties/model";
import { MaterialPropertyField } from "./MaterialPropertyField";

const material = mockPropertyTypes.LEGACY_MATERIAL;

/**
 * Legacy `MATERIAL` properties are shown, never edited: edit mode is always
 * read-only. Decisions: "Properties/Object and Material".
 */
const meta = {
  title: "Properties/MaterialPropertyField",
  component: MaterialPropertyField,
  args: {
    code: material.code,
    label: material.label,
    description: "Legacy openBIS material; read-only in NextLaBIS.",
    ...rawToFieldState(materialCodec, materialReferenceValues.LEGACY_MATERIAL),
    mode: "view",
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
  decorators: [
    (Story) => (
      <Box maw={320}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof MaterialPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const View: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CDSE", { exact: false })).toBeVisible();
    await expect(canvas.getByText("(CHEMICAL)")).toBeVisible();
  },
};

export const ViewEmpty: Story = {
  args: { value: null },
};

/** Edit mode shows the value with the lock, never an input. */
export const Edit: Story = {
  args: { mode: "edit", mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("Not editable")).toBeInTheDocument();
  },
};

export const EditEmpty: Story = {
  args: { mode: "edit", value: null },
};

/** A stored value that is not `CODE (TYPE)`: shown as is, with the error. */
export const ErrorInView: Story = {
  args: rawToFieldState(
    materialCodec,
    materialReferenceInvalidValues.LEGACY_MATERIAL,
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CdSe")).toBeVisible();
    await expect(canvas.getByText(/is not a material reference/)).toBeVisible();
  },
};

export const ErrorInEdit: Story = {
  args: {
    mode: "edit",
    ...rawToFieldState(
      materialCodec,
      materialReferenceInvalidValues.LEGACY_MATERIAL,
    ),
  },
};

export const LongLabel: Story = {
  args: {
    label:
      "Reference material used for the calibration of the absorption spectrometer",
  },
};

/** The smallest width a MATERIAL field ("medium") must support. */
export const NarrowContainer: Story = {
  args: rawToFieldState(
    materialCodec,
    materialReferenceLongValues.LEGACY_MATERIAL,
  ),
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.medium}>
        <Story />
      </Box>
    ),
  ],
};
