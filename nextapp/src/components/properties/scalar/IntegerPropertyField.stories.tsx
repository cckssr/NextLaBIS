import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  mockPropertyTypes,
  propertyEdgeCaseValues,
  propertyEdgeCaseValuesNative,
  propertyInvalidValues,
  quantumDotValues,
} from "../../../lib/mocks/mockPropertyTypes";
import { rawToFieldState } from "../../../lib/properties/fieldState";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import { NUMBER_ERRORS } from "../../../lib/properties/numberFormat";
import { integerCodec } from "../../../lib/properties/numericCodecs";
import {
  IntegerPropertyField,
  type IntegerPropertyFieldProps,
} from "./IntegerPropertyField.client";

const score = mockPropertyTypes.QUALITY_SCORE;
const temperature = mockPropertyTypes.STORAGE_TEMPERATURE;

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: IntegerPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <IntegerPropertyField
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/IntegerPropertyField",
  component: IntegerPropertyField,
  args: {
    code: score.code,
    label: score.label,
    description: score.description,
    ...rawToFieldState(
      integerCodec,
      quantumDotValues["QUANTUM_DOT_SAMPLE.QUALITY_SCORE"],
    ),
    mode: "edit",
    onChange: fn(),
    onBlur: fn(),
    onValidationChange: fn(),
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
  render: (args) => (
    <ControlledField
      key={`${args.mode}-${String(args.value)}-${args.invalidValue}`}
      {...args}
    />
  ),
  decorators: [
    (Story) => (
      <Box maw={320}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof IntegerPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

const temperatureArgs = {
  code: temperature.code,
  label: temperature.label,
  description: undefined,
  mandatory: true,
  ...rawToFieldState(
    integerCodec,
    quantumDotValues["QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE"],
  ),
};

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("92")).toBeVisible();
  },
};

export const ViewNegative: Story = {
  args: { ...temperatureArgs, mode: "view" },
};

export const ViewEmpty: Story = {
  args: { mode: "view", value: null },
};

/** Creating an object: empty input with an example as placeholder. */
export const EditEmpty: Story = {
  args: { ...temperatureArgs, value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: temperature.label });
    await expect(input).toHaveAttribute("placeholder", "e.g. 42");
    await userEvent.type(input, "-20");
    await expect(args.onChange).toHaveBeenLastCalledWith(-20);
  },
};

export const EditFilled: Story = {};

export const Mandatory: Story = {
  args: temperatureArgs,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: { hint: "Score of the last quality check" },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...temperatureArgs, value: null, error: "Required" },
};

/**
 * A decimal is not a whole number: the error appears on blur, the form keeps
 * the last valid value and learns the error through `onValidationChange`.
 */
export const InvalidInput: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "4.5");
    await expect(canvas.queryByText(NUMBER_ERRORS.integer)).toBeNull();
    await userEvent.tab();
    await expect(canvas.getByText(NUMBER_ERRORS.integer)).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalledWith(4.5);
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      NUMBER_ERRORS.integer,
    );

    await userEvent.clear(input);
    await userEvent.type(input, "45");
    await expect(canvas.queryByText(NUMBER_ERRORS.integer)).toBeNull();
    await expect(args.onChange).toHaveBeenLastCalledWith(45);
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(null);
  },
};

/** Clearing the input unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/**
 * Input helpers: digit groups with spaces, a typeset minus, and whole
 * numbers written with an exponent. On blur the input shows what was
 * understood.
 */
export const TypingHelpers: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "1 000");
    await expect(args.onChange).toHaveBeenLastCalledWith(1000);
    await userEvent.tab();
    await expect(input).toHaveValue("1000");

    await userEvent.clear(input);
    // typeset minus sign (U+2212), as copied from formatted text
    await userEvent.type(input, "\u221220");
    await expect(args.onChange).toHaveBeenLastCalledWith(-20);

    await userEvent.clear(input);
    await userEvent.type(input, "1e3");
    await expect(args.onChange).toHaveBeenLastCalledWith(1000);
  },
};

/** Thousands are grouped with narrow spaces from five digits on. */
export const ViewGrouped: Story = {
  args: { mode: "view", value: 1588000 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("1\u202F588\u202F000", {
        normalizer: (text) => text.trim(),
      }),
    ).toBeVisible();
  },
};

/** A stored value that is not a whole number: shown as is, with the error. */
export const ErrorInView: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      integerCodec,
      propertyInvalidValues["QUANTUM_DOT_SAMPLE.QUALITY_SCORE"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("92.5")).toBeVisible();
    await expect(canvas.getByText(/is not a whole number/)).toBeVisible();
  },
};

/** Editing a stored invalid value starts from it, so it can be corrected. */
export const EditInvalidStored: Story = {
  args: {
    ...temperatureArgs,
    ...rawToFieldState(
      integerCodec,
      propertyInvalidValues["QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE"],
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("-20 °C");
    // Only leaving the field reports nothing: the stored value may stay.
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onValidationChange).not.toHaveBeenCalled();
    await userEvent.clear(input);
    await userEvent.type(input, "-20");
    await expect(args.onChange).toHaveBeenLastCalledWith(-20);
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("92")).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { readOnly: true, value: null },
};

export const LongLabel: Story = {
  args: {
    label:
      "Number of synthesis cycles until the emission peak stabilized (cycles)",
    mandatory: true,
  },
};

/** The smallest width an INTEGER field ("narrow") must support. */
export const NarrowContainer: Story = {
  args: { ...temperatureArgs, value: null, error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.narrow}>
        <Story />
      </Box>
    ),
  ],
};

/** A value sent as a JSON number instead of a string parses the same. */
export const NativeRawValue: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      integerCodec,
      propertyEdgeCaseValuesNative["QUANTUM_DOT_SAMPLE.QUALITY_SCORE"],
    ),
  },
};

/**
 * Known limitation: openBIS INTEGER is a Java long; beyond 2^53 JavaScript
 * loses precision ("…993" is shown as "…992"). Documented, not handled.
 */
export const BeyondSafeIntegerRange: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      integerCodec,
      propertyEdgeCaseValues["QUANTUM_DOT_SAMPLE.QUALITY_SCORE"],
    ),
  },
};
