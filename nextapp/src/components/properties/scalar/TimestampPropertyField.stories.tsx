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
import { fieldCaseArgs } from "../../../lib/mocks/fieldCases/fieldCase";
import { timestampCases } from "../../../lib/mocks/fieldCases/timestampCases";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import {
  TimestampPropertyField,
  type TimestampPropertyFieldProps,
} from "./TimestampPropertyField.client";

const args = (name: keyof typeof timestampCases) =>
  fieldCaseArgs(timestampCases[name], timestampCodec);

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
    ...args("typical"),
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

/**
 * openBIS stores UTC (here 2026-09-29 22:00); the field shows the time zone of
 * the browser, which Storybook pins to Europe/Berlin (toolbar "Time zone").
 */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Sep 30, 2026, 12:00\sAM \+02:00$/),
    ).toBeVisible();
  },
};

/** Another time zone; seconds show only when they are not zero. */
export const ViewOtherTimeZone: Story = {
  args: { ...args("seconds"), mode: "view" },
  globals: { timeZone: "America/New_York" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Dec 31, 2026, 11:59:59\sPM -05:00$/),
    ).toBeVisible();
  },
};

/** German display locale: 24-hour clock, same time and offset. */
export const ViewGermanLocale: Story = {
  args: { mode: "view" },
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("30.09.2026, 00:00 +02:00")).toBeVisible();
  },
};

export const ViewEmpty: Story = {
  args: { ...args("empty"), mode: "view" },
};

/** Creating an object: empty input with an example as placeholder. */
export const EditEmpty: Story = {
  args: args("empty"),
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
  args: args("mandatory"),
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
  args: { ...args("mandatoryMissing"), error: "Required" },
};

/**
 * The offset is optional: without one, the time is meant in the browser's
 * time zone. A typed offset is respected, and blur shows the same instant in
 * the browser's time zone.
 */
export const TypingHelpers: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-10-01 14:30");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-10-01T12:30:00+00:00",
    );

    await userEvent.clear(input);
    await userEvent.type(input, "30.09.2026 8:05:07 Z");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-09-30T08:05:07+00:00",
    );
    await userEvent.tab();
    await expect(input).toHaveValue("2026-09-30 10:05:07 +02:00");
  },
};

/** The date part takes every spelling of a DATE; the time follows after a space. */
export const DateSpellings: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "20261230 14:30");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-12-30T13:30:00+00:00",
    );
    await userEvent.clear(input);
    await userEvent.type(input, "15.3.26 8:00");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-03-15T07:00:00+00:00",
    );
  },
};

/** The offset follows daylight saving time at the typed date, not today's. */
export const OffsetFollowsDate: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    for (const [typed, expected] of [
      ["2026-01-15 14:30", "2026-01-15T13:30:00+00:00"],
      ["2026-07-15 14:30", "2026-07-15T12:30:00+00:00"],
    ]) {
      await userEvent.clear(input);
      await userEvent.type(input, typed);
      await expect(args.onChange).toHaveBeenLastCalledWith(expected);
    }
    await userEvent.tab();
    await expect(input).toHaveValue("2026-07-15 14:30 +02:00");
  },
};

/** Date without a time means midnight. */
export const DateOnlyIsMidnight: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-10-01");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-09-30T22:00:00+00:00",
    );
  },
};

/**
 * A time that does not exist: the error appears on blur, the form keeps the
 * last valid value and learns the error through `onValidationChange`.
 */
export const InvalidInput: Story = {
  args: args("empty"),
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
      "2026-09-30T21:00:00+00:00",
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

/** The calendar changes only the date; the time of day stays. */
export const PickFromCalendar: Story = {
  args: args("mandatory"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pick a date" }));
    const day = await within(document.body).findByRole("button", {
      name: /15 January 2026/,
    });
    await userEvent.click(day);
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-01-15T13:05:00+00:00",
    );
  },
};

/** A stored value that is not a timestamp: shown as is, with the error. */
export const ErrorInView: Story = {
  args: { ...args("invalid"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("next Friday")).toBeVisible();
    await expect(canvas.getByText(/is not a timestamp/)).toBeVisible();
    // A value shown with an error is not offered for copying (decision 31).
    await expect(canvas.queryByRole("button", { name: /^Copy/ })).toBeNull();
  },
};

/** Editing a stored invalid value starts from it, so it can be corrected. */
export const EditInvalidStored: Story = {
  args: args("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("next Friday");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-10-02 09:00 +02:00");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "2026-10-02T07:00:00+00:00",
    );
  },
};

/** A managed property is locked: only its script writes it. */
export const ReadOnly: Story = {
  args: args("locked"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.getByText(/^Jan 21, 2026, 10:45\sAM \+01:00$/),
    ).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: args("lockedEmpty"),
};

export const LongLabel: Story = {
  args: args("longLabel"),
};

/** The smallest width a TIMESTAMP field ("medium") must support. */
export const NarrowContainer: Story = {
  args: { ...args("mandatory"), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.medium}>
        <Story />
      </Box>
    ),
  ],
};

/** An epoch-ms raw value is shown like the string form. */
export const NativeRawValue: Story = {
  args: { ...args("native"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Sep 30, 2026, 12:00\sAM \+02:00$/),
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
