import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn, within } from "storybook/test";

import { DATE_ERRORS } from "../../../lib/properties/dateTime";
import { runDateCases } from "../../../lib/mocks/dateTimeCases";
import { dateCodec } from "../../../lib/properties/dateTimeCodecs";
import {
  dateTimeEdgeCaseValues,
  dateTimeInvalidValues,
  dateTimeNativeValues,
} from "../../../lib/mocks/mockDateTimeValues";
import {
  mockPropertyTypes,
  quantumDotValues,
} from "../../../lib/mocks/mockPropertyTypes";
import { rawToFieldState } from "../../../lib/properties/fieldState";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import {
  DatePropertyField,
  type DatePropertyFieldProps,
} from "./DatePropertyField.client";

const synthesis = mockPropertyTypes.SYNTHESIS_DATE;

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: DatePropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <DatePropertyField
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
  title: "Properties/DatePropertyField",
  component: DatePropertyField,
  args: {
    code: synthesis.code,
    label: synthesis.label,
    description: "Day the batch was synthesized.",
    ...rawToFieldState(
      dateCodec,
      quantumDotValues["QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE"],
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
} satisfies Meta<typeof DatePropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Feb 12, 2026")).toBeVisible();
  },
};

/** German display locale; edit mode keeps ISO (see the MDX page). */
export const ViewGermanLocale: Story = {
  args: { mode: "view" },
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("12.02.2026")).toBeVisible();
  },
};

export const ViewEmpty: Story = {
  args: { mode: "view", value: null },
};

/** Creating an object: empty input with an example as placeholder. */
export const EditEmpty: Story = {
  args: { value: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "placeholder",
      "e.g. 2026-02-12",
    );
  },
};

export const EditFilled: Story = {};

export const Mandatory: Story = {
  args: { mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: { hint: "Day of the synthesis, not of the measurement" },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { value: null, mandatory: true, error: "Required" },
};

/** Typing works: ISO and the dotted German form, both stored as ISO. */
export const TypingHelpers: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "2026-02-12");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-02-12");

    await userEvent.clear(input);
    await userEvent.type(input, "5.3.2026");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-03-05");
    await userEvent.tab();
    await expect(input).toHaveValue("2026-03-05");
  },
};

/**
 * Accepted spellings (ISO and German, never US): separators `-` `.` `/`,
 * one-digit day and month, two-digit years, and digits only.
 */
export const InputFormats: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    const cases: [string, string][] = [
      ["20261230", "2026-12-30"],
      ["15012027", "2027-01-15"],
      ["15-1-2027", "2027-01-15"],
      ["15.3.26", "2026-03-15"],
      ["15.3.70", "1970-03-15"],
      ["150326", "2026-03-15"],
      ["2026/3/5", "2026-03-05"],
      ["2026.03.05", "2026-03-05"],
    ];
    for (const [typed, expected] of cases) {
      await userEvent.clear(input);
      await userEvent.type(input, typed);
      await expect(args.onChange).toHaveBeenLastCalledWith(expected);
    }
  },
};

/**
 * A day that does not exist: the error appears on blur, the form keeps the
 * last valid value and learns the error through `onValidationChange`.
 */
export const InvalidInput: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "2026-02-30");
    await expect(canvas.queryByText(DATE_ERRORS.invalid)).toBeNull();
    await userEvent.tab();
    await expect(canvas.getByText(DATE_ERRORS.invalid)).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalledWith("2026-02-30");
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      DATE_ERRORS.invalid,
    );

    await userEvent.clear(input);
    await userEvent.type(input, "2026-02-28");
    await expect(canvas.queryByText(DATE_ERRORS.invalid)).toBeNull();
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-02-28");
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

/** The calendar button picks a date and closes. */
export const PickFromCalendar: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pick a date" }));
    const day = await within(document.body).findByRole("button", {
      name: /15 March 2026/,
    });
    await userEvent.click(day);
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-03-15");
    await expect(canvas.getByRole("textbox")).toHaveValue("2026-03-15");
  },
};

/** A stored value that is not a calendar day: shown as is, with the error. */
export const ErrorInView: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      dateCodec,
      dateTimeInvalidValues["QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2026-02-30")).toBeVisible();
    await expect(canvas.getByText(/is not a date/)).toBeVisible();
  },
};

/** Editing a stored invalid value starts from it, so it can be corrected. */
export const EditInvalidStored: Story = {
  args: rawToFieldState(
    dateCodec,
    dateTimeInvalidValues["QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE"],
  ),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("2026-02-30");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-02-28");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-02-28");
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("Feb 12, 2026")).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { readOnly: true, value: null },
};

export const LongLabel: Story = {
  args: {
    label:
      "Date of the last successful synthesis before the batch was split (calendar day)",
    mandatory: true,
  },
};

/** The smallest width a DATE field ("narrow") must support. */
export const NarrowContainer: Story = {
  args: { value: null, error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.narrow}>
        <Story />
      </Box>
    ),
  ],
};

/** An epoch-ms raw value (typed getter) is read in UTC and parses the same. */
export const NativeRawValue: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      dateCodec,
      dateTimeNativeValues["QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Feb 12, 2026")).toBeVisible();
  },
};

/** 29 February of a leap year is valid. */
export const LeapDay: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      dateCodec,
      dateTimeEdgeCaseValues["QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE"],
    ),
  },
};

/**
 * Generated parsing matrix (`lib/properties/dateTimeCases.ts`): 13 boundary
 * dates (leap days, month ends, the two-digit-year pivot) in every spelling
 * (3 separators, padded or not, YYYY-first, day-first, two-digit year, digits
 * only, extra whitespace), the order rules, about 35 invalid inputs, and raw
 * values. Failures are listed in the assertion message.
 */
export const ParsingMatrix: Story = {
  args: { mode: "view" },
  play: async () => {
    await expect(runDateCases()).toEqual([]);
  },
};
