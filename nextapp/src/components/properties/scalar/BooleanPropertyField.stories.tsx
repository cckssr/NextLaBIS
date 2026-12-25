import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { booleanCases } from "@/lib/mocks/fieldCases/booleanCases";
import { fieldCaseArgs } from "@/lib/mocks/fieldCases/fieldCase";
import { booleanCodec } from "@/lib/properties/codecs/booleanCodecs";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import {
  BooleanPropertyField,
  type BooleanPropertyFieldProps,
} from "./BooleanPropertyField.client";

/**
 * Holds the value like a form would, and forwards to the spies. A change
 * replaces a stored invalid value, so its error goes too.
 */
function ControlledField(args: BooleanPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [error, setError] = useState(args.error);
  return (
    <BooleanPropertyField
      {...args}
      value={value}
      error={error}
      onChange={(next) => {
        setValue(next);
        if (args.invalidValue !== undefined) setError(undefined);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/Fields/BooleanPropertyField",
  component: BooleanPropertyField,
  args: {
    ...fieldCaseArgs(booleanCases.yes, booleanCodec),
    mode: "edit",
    onChange: fn(),
    onBlur: fn(),
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
    value: { control: "inline-radio", options: [true, false, null] },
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
} satisfies Meta<typeof BooleanPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

const caseArgs = (name: keyof typeof booleanCases) =>
  fieldCaseArgs(booleanCases[name], booleanCodec);

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Yes")).toBeVisible();
    await expect(canvas.queryByRole("checkbox")).toBeNull();
  },
};

/** `false` is a value, shown as "No", not as unset. */
export const ViewNo: Story = {
  args: { ...caseArgs("no"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No")).toBeVisible();
  },
};

export const ViewEmpty: Story = {
  args: { ...caseArgs("unset"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not set")).toBeInTheDocument();
  },
};

/**
 * Creating an object: a hollow chip (indeterminate). A click sets Yes, the
 * next one No; clicks never return to unset.
 */
export const EditEmpty: Story = {
  args: caseArgs("unset"),
  play: async ({ canvas, userEvent, args }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).toHaveProperty("indeterminate", true);
    await expect(canvas.queryByRole("button", { name: /Clear/ })).toBeNull();
    await userEvent.click(box);
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await expect(box).toBeChecked();
    await userEvent.click(box);
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
    await expect(box).not.toBeChecked();
    await expect(box).toHaveProperty("indeterminate", false);
  },
};

export const EditFilled: Story = {};

export const EditNo: Story = {
  args: caseArgs("no"),
};

/** The clear button and Delete / Backspace return to unset. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const box = canvas.getByRole("checkbox");
    await userEvent.click(
      canvas.getByRole("button", { name: `Clear ${args.label}` }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(box).toHaveProperty("indeterminate", true);
    await expect(box).toHaveFocus();

    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard("{Delete}");
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

export const Mandatory: Story = {
  args: caseArgs("mandatory"),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: { hint: "Set after the quality check" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toHaveAccessibleDescription(
      "Set after the quality check",
    );
  },
};

/** A form-level error: mandatory and still unset on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...caseArgs("mandatoryUnset"), error: "Required" },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).toHaveAttribute("aria-invalid", "true");
    await expect(box).toHaveAccessibleDescription("Required");
  },
};

/** A stored value that is not a boolean: shown as is, with the error. */
export const ErrorInView: Story = {
  args: { ...caseArgs("invalid"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("yes")).toBeVisible();
    await expect(canvas.getByText(/is not Yes or No/)).toBeVisible();
  },
};

/**
 * Editing a stored invalid value: unset with the error until the user picks
 * Yes or No, or clears it. Clearing is a change, so the form writes it.
 */
export const EditInvalidStored: Story = {
  args: caseArgs("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/is not Yes or No/)).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: `Clear ${args.label}` }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(canvas.queryByText(/is not Yes or No/)).toBeNull();
  },
};

export const ReadOnly: Story = {
  args: caseArgs("locked"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("checkbox")).toBeNull();
    await expect(canvas.getByText("Yes")).toBeVisible();
    await expect(
      canvas.getByText(/^Not editable: openBIS computes/),
    ).toBeInTheDocument();
  },
};

export const ReadOnlyEmpty: Story = {
  args: caseArgs("lockedUnset"),
};

export const LongLabel: Story = {
  args: caseArgs("longLabel"),
};

/** The smallest width a BOOLEAN field must support. */
export const NarrowContainer: Story = {
  args: {
    ...caseArgs("mandatoryUnset"),
    error: "Required",
    hint: "Set after the quality check",
  },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

/** A value sent as a JSON boolean instead of a string parses the same. */
export const NativeRawValue: Story = {
  args: { ...caseArgs("nativeBoolean"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No")).toBeVisible();
  },
};

/** Yes, No and Not set chips are equally wide, so toggling never moves the layout. */
export const EqualWidth: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const box = canvas.getByRole("checkbox");
    const chip = () => box.parentElement?.querySelector("label") as HTMLElement;
    const yesWidth = chip().getBoundingClientRect().width;
    await userEvent.click(box);
    await expect(box).not.toBeChecked();
    await expect(chip().getBoundingClientRect().width).toBeCloseTo(yesWidth, 0);
    await userEvent.click(
      canvas.getByRole("button", { name: `Clear ${args.label}` }),
    );
    await expect(box).toHaveProperty("indeterminate", true);
    await expect(chip().getBoundingClientRect().width).toBeCloseTo(yesWidth, 0);
  },
};
