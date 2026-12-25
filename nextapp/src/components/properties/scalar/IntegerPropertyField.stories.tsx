import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { fieldCaseArgs } from "../../../lib/mocks/fieldCases/fieldCase";
import { integerCases } from "../../../lib/mocks/fieldCases/integerCases";
import { PROPERTY_FIELD_MIN_WIDTH } from "../../../lib/properties/model";
import { NUMBER_ERRORS } from "../../../lib/properties/format/numberFormat";
import { integerCodec } from "../../../lib/properties/codecs/numericCodecs";
import {
  IntegerPropertyField,
  type IntegerPropertyFieldProps,
} from "./IntegerPropertyField.client";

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
  title: "Properties/Fields/IntegerPropertyField",
  component: IntegerPropertyField,
  args: {
    ...fieldCaseArgs(integerCases.typical, integerCodec),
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

const caseArgs = (name: keyof typeof integerCases) =>
  fieldCaseArgs(integerCases[name], integerCodec);

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("92")).toBeVisible();
  },
};

export const ViewNegative: Story = {
  args: { ...caseArgs("mandatoryNegative"), mode: "view" },
};

export const ViewEmpty: Story = {
  args: { ...caseArgs("unset"), mode: "view" },
};

/** Creating an object: empty input with an example as placeholder. */
export const EditEmpty: Story = {
  args: caseArgs("mandatoryUnset"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
    await expect(input).toHaveAttribute("placeholder", "e.g. 42");
    await userEvent.type(input, "-20");
    await expect(args.onChange).toHaveBeenLastCalledWith(-20n);
  },
};

export const EditFilled: Story = {};

export const Mandatory: Story = {
  args: caseArgs("mandatoryNegative"),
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
  args: { ...caseArgs("mandatoryUnset"), error: "Required" },
};

/**
 * A decimal is not a whole number: the error appears on blur, the form keeps
 * the last valid value and learns the error through `onValidationChange`.
 */
export const InvalidInput: Story = {
  args: caseArgs("unset"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "4.5");
    await expect(canvas.queryByText(NUMBER_ERRORS.integer)).toBeNull();
    await userEvent.tab();
    await expect(canvas.getByText(NUMBER_ERRORS.integer)).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).toHaveBeenLastCalledWith(4n);
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      NUMBER_ERRORS.integer,
    );

    await userEvent.clear(input);
    await userEvent.type(input, "45");
    await expect(canvas.queryByText(NUMBER_ERRORS.integer)).toBeNull();
    await expect(args.onChange).toHaveBeenLastCalledWith(45n);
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
  args: caseArgs("unset"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "1 000");
    await expect(args.onChange).toHaveBeenLastCalledWith(1000n);
    await userEvent.tab();
    await expect(input).toHaveValue("1000");

    await userEvent.clear(input);
    // typeset minus sign (U+2212), as copied from formatted text
    await userEvent.type(input, "\u221220");
    await expect(args.onChange).toHaveBeenLastCalledWith(-20n);

    await userEvent.clear(input);
    await userEvent.type(input, "1e3");
    await expect(args.onChange).toHaveBeenLastCalledWith(1000n);
  },
};

/** Thousands are grouped with narrow spaces from five digits on. */
export const ViewGrouped: Story = {
  args: { ...caseArgs("large"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("1\u202F200\u202F000", {
        normalizer: (text) => text.trim(),
      }),
    ).toBeVisible();
  },
};

/** A stored value that is not a whole number: shown as is, with the error. */
export const ErrorInView: Story = {
  args: { ...caseArgs("invalidDecimal"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("92.5")).toBeVisible();
    await expect(canvas.getByText(/is not a whole number/)).toBeVisible();
  },
};

/** Editing a stored invalid value starts from it, so it can be corrected. */
export const EditInvalidStored: Story = {
  args: caseArgs("invalidUnit"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("-20 °C");
    // Only leaving the field reports nothing: the stored value may stay.
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onValidationChange).not.toHaveBeenCalled();
    await userEvent.clear(input);
    await userEvent.type(input, "-20");
    await expect(args.onChange).toHaveBeenLastCalledWith(-20n);
  },
};

export const ReadOnly: Story = {
  args: caseArgs("locked"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("180")).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: caseArgs("lockedUnset"),
};

export const LongLabel: Story = {
  args: caseArgs("longLabel"),
};

/** The smallest width an INTEGER field must support. */
export const NarrowContainer: Story = {
  args: { ...caseArgs("mandatoryUnset"), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

/** A value sent as a JSON number instead of a string parses the same. */
export const NativeRawValue: Story = {
  args: { ...caseArgs("nativeNumber"), mode: "view" },
};

/** openBIS stores a Java long; every digit beyond 2^53 is kept and shown. */
export const BeyondSafeIntegerRange: Story = {
  args: { ...caseArgs("beyondSafeInteger"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("9\u202F007\u202F199\u202F254\u202F740\u202F993", {
        normalizer: (text) => text.trim(),
      }),
    ).toBeVisible();
  },
};

/** The largest INTEGER is editable; one more is an error, not rounded. */
export const RangeLimit: Story = {
  args: caseArgs("unset"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "9223372036854775807");
    await expect(args.onChange).toHaveBeenLastCalledWith(9223372036854775807n);
    await userEvent.clear(input);
    await userEvent.type(input, "9223372036854775808");
    await userEvent.tab();
    await expect(canvas.getByText(NUMBER_ERRORS.integerRange)).toBeVisible();
    await expect(args.onChange).not.toHaveBeenCalledWith(9223372036854775808n);
  },
};
