import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { expect } from "storybook/test";

import { fieldCaseArgs } from "../../../lib/mocks/fieldCases/fieldCase";
import { materialCases } from "../../../lib/mocks/fieldCases/materialCases";
import { materialCodec } from "../../../lib/properties/codecs/materialCodecs";
import { PROPERTY_FIELD_MIN_WIDTH } from "../../../lib/properties/model";
import { MaterialPropertyField } from "./MaterialPropertyField";

const meta = {
  title: "Properties/Fields/MaterialPropertyField",
  component: MaterialPropertyField,
  args: {
    ...fieldCaseArgs(materialCases.typical, materialCodec),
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
  args: fieldCaseArgs(materialCases.empty, materialCodec),
};

/** Edit mode shows the value with the lock, never an input. */
export const Edit: Story = {
  args: {
    ...fieldCaseArgs(materialCases.mandatoryLongLabel, materialCodec),
    mode: "edit",
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.getByText(/^Not editable: materials/),
    ).toBeInTheDocument();
  },
};

export const EditEmpty: Story = {
  args: { ...fieldCaseArgs(materialCases.empty, materialCodec), mode: "edit" },
};

/** A stored value that is not `CODE (TYPE)`: shown as is, with the error. */
export const ErrorInView: Story = {
  args: fieldCaseArgs(materialCases.invalid, materialCodec),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CdSe")).toBeVisible();
    await expect(canvas.getByText(/is not a material reference/)).toBeVisible();
  },
};

export const ErrorInEdit: Story = {
  args: {
    ...fieldCaseArgs(materialCases.invalid, materialCodec),
    mode: "edit",
  },
};

export const LongLabel: Story = {
  args: fieldCaseArgs(materialCases.mandatoryLongLabel, materialCodec),
};

/** The smallest width a MATERIAL field must support. */
export const NarrowContainer: Story = {
  args: fieldCaseArgs(materialCases.longValue, materialCodec),
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};
