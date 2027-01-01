import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { fieldCaseArgs } from "@/lib/mocks/fieldCases/fieldCase";
import { varcharCases } from "@/lib/mocks/fieldCases/varcharCases";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { varcharCodec } from "@/lib/properties/codecs/textCodecs";
import {
  VarcharPropertyField,
  type VarcharPropertyFieldProps,
} from "./VarcharPropertyField.client";

const args = (name: keyof typeof varcharCases) =>
  fieldCaseArgs(varcharCases[name], varcharCodec);

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: VarcharPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <VarcharPropertyField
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
  title: "Properties/Fields/VarcharPropertyField",
  component: VarcharPropertyField,
  args: {
    ...args("typical"),
    mode: "edit",
    onChange: fn(),
    onBlur: fn(),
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
      <Box maw={360}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof VarcharPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("SC-2026-000147")).toBeVisible();
  },
};

export const ViewEmpty: Story = {
  args: { ...args("empty"), mode: "view" },
};

/** A long value without spaces wraps instead of overflowing. */
export const ViewLongValue: Story = {
  args: { ...args("longValue"), mode: "view" },
};

export const ViewUnicode: Story = {
  args: { ...args("unicode"), mode: "view" },
};

/** Creating an object: empty input, no default placeholder. */
export const EditEmpty: Story = {
  args: args("mandatoryEmpty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
    await expect(input).not.toHaveAttribute("placeholder");
    await userEvent.type(input, "QD_B4_001");
    await expect(args.onChange).toHaveBeenLastCalledWith("QD_B4_001");
  },
};

export const EditFilled: Story = {};

/** A placeholder only helps when it fits the property, so it comes per property. */
export const WithPlaceholder: Story = {
  args: { ...args("empty"), placeholder: "e.g. SC-2026-000148" },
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
  args: { hint: "SC-<year>-<number>" },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...args("mandatoryEmpty"), error: "Required" },
};

/**
 * Leading and trailing spaces never reach `onChange`; on blur the input
 * shows the trimmed text.
 */
export const Trimming: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "  QD_B4_001  ");
    await expect(args.onChange).toHaveBeenLastCalledWith("QD_B4_001");
    await expect(args.onChange).not.toHaveBeenCalledWith("  QD_B4_001  ");
    await userEvent.tab();
    await expect(input).toHaveValue("QD_B4_001");
  },
};

/** Spaces only mean unset. */
export const WhitespaceOnly: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "   ");
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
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
 * Pasted line breaks become spaces; a browser would drop them and glue
 * "Line one" and "Line two" together.
 */
export const PasteMultiline: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.paste("CdSe core\nZnS shell");
    await expect(args.onChange).toHaveBeenLastCalledWith("CdSe core ZnS shell");
    await expect(input).toHaveValue("CdSe core ZnS shell");
  },
};

/**
 * Text pasted from PDFs often carries decomposed accents ("e" + combining
 * accent). It is normalized to the composed form (NFC), which looks the same
 * but compares and searches correctly.
 */
export const UnicodeNormalization: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("textbox"), "Cafe\u0301");
    await expect(args.onChange).toHaveBeenLastCalledWith("Caf\u00e9");
  },
};

/** A list stored in a single-value property: shown as text, with the error. */
export const ErrorInView: Story = {
  args: { ...args("invalid"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("QD_B1_001,QD_B1_002")).toBeVisible();
    await expect(canvas.getByText(/is a list/)).toBeVisible();
  },
};

/**
 * Editing a stored list starts from its text. Leaving the field without
 * typing changes nothing: joining a list into one text would change the
 * data, so only an edit commits.
 */
export const EditInvalidStored: Story = {
  args: args("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("QD_B1_001,QD_B1_002");
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Emptying the input unsets an invalid stored value. */
export const ClearInvalidStored: Story = {
  args: args("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** A property openBIS computes itself (dynamic property). */
export const ReadOnly: Story = {
  args: args("locked"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("SIG-LOT-X-48213")).toBeVisible();
    await expect(
      canvas.getByText(/^Not editable: openBIS computes/),
    ).toBeInTheDocument();
  },
};

export const ReadOnlyEmpty: Story = {
  args: args("lockedEmpty"),
};

export const LongLabel: Story = {
  args: args("longLabel"),
};

/** The smallest width a VARCHAR field must support. */
export const NarrowContainer: Story = {
  args: { ...args("longValue"), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

/** A value sent as a JSON number is read as its text. */
export const NativeRawValue: Story = {
  args: { ...args("native"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1001")).toBeVisible();
  },
};
