import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn, within } from "storybook/test";

import { TIMESTAMP_ERRORS } from "../../../lib/properties/dateTime";
import { runTimestampCases } from "../../../lib/mocks/dateTimeCases";
import {
  clipboardWriteText,
  stubClipboard,
} from "../../../lib/mocks/clipboardStub";
import { timestampCodec } from "../../../lib/properties/dateTimeCodecs";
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
  TimestampPropertyField,
  type TimestampPropertyFieldProps,
} from "./TimestampPropertyField.client";

const expires = mockPropertyTypes.EXPIRATION_DATE;

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: TimestampPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <TimestampPropertyField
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
  title: "Properties/TimestampPropertyField",
  component: TimestampPropertyField,
  args: {
    code: expires.code,
    label: expires.label,
    description: "Moment the sample must be discarded.",
    ...rawToFieldState(
      timestampCodec,
      quantumDotValues["QUANTUM_DOT_SAMPLE.EXPIRATION_DATE"],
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
} satisfies Meta<typeof TimestampPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The stored offset is shown, not converted to the viewer's zone. */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Sep 30, 2026, 12:00\sAM \+02:00$/),
    ).toBeVisible();
  },
};

/** Seconds show only when they are not zero; negative offsets work. */
export const ViewWithSecondsAndNegativeOffset: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      timestampCodec,
      dateTimeEdgeCaseValues["QUANTUM_DOT_SAMPLE.EXPIRATION_DATE"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Dec 31, 2026, 11:59:59\sPM -05:00$/),
    ).toBeVisible();
  },
};

/** German display locale: 24-hour clock, stored offset kept. */
export const ViewGermanLocale: Story = {
  args: { mode: "view" },
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("30.09.2026, 00:00 +02:00")).toBeVisible();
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
      "e.g. 2026-09-30 14:30",
    );
  },
};

export const EditFilled: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveValue(
      "2026-09-30 00:00 +02:00",
    );
  },
};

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
  args: {
    hint: "Date, time and optional offset, e.g. 2026-09-30 14:30 +02:00",
  },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { value: null, mandatory: true, error: "Required" },
};

/**
 * Typing works. An offset typed is kept; without one, the offset of the
 * current value stays (here +02:00), so editing the time does not shift
 * the instant.
 */
export const TypingHelpers: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-10-01 14:30");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-10-01T14:30:00+02:00",
    );

    await userEvent.clear(input);
    await userEvent.type(input, "30.09.2026 8:05:07 Z");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-09-30T08:05:07+00:00",
    );
    await userEvent.tab();
    await expect(input).toHaveValue("2026-09-30 08:05:07 +00:00");
  },
};

/** The date part takes every spelling of a DATE; the time follows after a space. */
export const DateSpellings: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "20261230 14:30");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-12-30T14:30:00+02:00",
    );
    await userEvent.clear(input);
    await userEvent.type(input, "15.3.26 8:00");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-03-15T08:00:00+02:00",
    );
  },
};

/** Date without a time means midnight. */
export const DateOnlyIsMidnight: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-10-01");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-10-01T00:00:00+02:00",
    );
  },
};

/**
 * A time that does not exist: the error appears on blur, the form keeps the
 * last valid value and learns the error through `onValidationChange`.
 */
export const InvalidInput: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "2026-09-30 25:00 +02:00");
    await expect(canvas.queryByText(TIMESTAMP_ERRORS.invalidTime)).toBeNull();
    await userEvent.tab();
    await expect(canvas.getByText(TIMESTAMP_ERRORS.invalidTime)).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalledWith(
      expect.stringContaining("T25"),
    );
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      TIMESTAMP_ERRORS.invalidTime,
    );

    await userEvent.clear(input);
    await userEvent.type(input, "2026-09-30 23:00 +02:00");
    await expect(canvas.queryByText(TIMESTAMP_ERRORS.invalidTime)).toBeNull();
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-09-30T23:00:00+02:00",
    );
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

/** The calendar changes only the date; time and offset stay. */
export const PickFromCalendar: Story = {
  args: rawToFieldState(timestampCodec, "2026-09-30 14:30:00 +0200"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pick a date" }));
    const day = await within(document.body).findByRole("button", {
      name: /15 September 2026/,
    });
    await userEvent.click(day);
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-09-15T14:30:00+02:00",
    );
  },
};

/** A stored value that is not a timestamp: shown as is, with the error. */
export const ErrorInView: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      timestampCodec,
      dateTimeInvalidValues["QUANTUM_DOT_SAMPLE.EXPIRATION_DATE"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("next Friday")).toBeVisible();
    await expect(canvas.getByText(/is not a timestamp/)).toBeVisible();
    // A value shown with an error is not offered for copying (decision 31).
    await expect(canvas.queryByRole("button", { name: /^Copy/ })).toBeNull();
  },
};

/** Editing a stored invalid value starts from it, so it can be corrected. */
export const EditInvalidStored: Story = {
  args: rawToFieldState(
    timestampCodec,
    dateTimeInvalidValues["QUANTUM_DOT_SAMPLE.EXPIRATION_DATE"],
  ),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("next Friday");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-10-02 09:00 +02:00");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-10-02T09:00:00+02:00",
    );
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.getByText(/^Sep 30, 2026, 12:00\sAM \+02:00$/),
    ).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { readOnly: true, value: null },
};

export const LongLabel: Story = {
  args: {
    label:
      "Moment after which the sample must be discarded according to the storage policy",
    mandatory: true,
  },
};

/** The smallest width a TIMESTAMP field ("medium") must support. */
export const NarrowContainer: Story = {
  args: { error: "Required", mandatory: true },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.medium}>
        <Story />
      </Box>
    ),
  ],
};

/** An epoch-ms raw value carries no zone, so it is shown in UTC. */
export const NativeRawValue: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      timestampCodec,
      dateTimeNativeValues["QUANTUM_DOT_SAMPLE.EXPIRATION_DATE"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Sep 29, 2026, 10:00\sPM \+00:00$/),
    ).toBeVisible();
  },
};

/**
 * Generated parsing matrix (`lib/properties/dateTimeCases.ts`): 6 date
 * spellings × 8 time forms × 10 offset forms (with a space, glued, or `T`),
 * invalid dates, times and offsets, raw values, and a serialize/parse round
 * trip. Failures are listed in the assertion message.
 */
export const ParsingMatrix: Story = {
  args: { mode: "view" },
  play: async () => {
    await expect(runTimestampCases()).toEqual([]);
  },
};

/** Copy in view mode copies the timestamp as openBIS stores it (decision 31). */
export const CopyStoredValue: Story = {
  args: { mode: "view" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Copy ${args.label}` }),
    );
    await expect(clipboardWriteText).toHaveBeenCalledWith(
      timestampCodec.serialize(args.value ?? null),
    );
  },
};
