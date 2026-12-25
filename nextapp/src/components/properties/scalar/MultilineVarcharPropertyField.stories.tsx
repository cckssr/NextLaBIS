import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { fieldCaseArgs } from "@/lib/mocks/fieldCases/fieldCase";
import { multilineVarcharCases } from "@/lib/mocks/fieldCases/multilineVarcharCases";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { multilineVarcharCodec } from "@/lib/properties/codecs/textCodecs";
import {
  MultilineVarcharPropertyField,
  type MultilineVarcharPropertyFieldProps,
} from "./MultilineVarcharPropertyField.client";

const args = (name: keyof typeof multilineVarcharCases) =>
  fieldCaseArgs(multilineVarcharCases[name], multilineVarcharCodec);
const mobile = { viewport: { value: "mobile1", isRotated: false } };

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: MultilineVarcharPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <MultilineVarcharPropertyField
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
  title: "Properties/Fields/MultilineVarcharPropertyField",
  component: MultilineVarcharPropertyField,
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
      <Box maw={720}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof MultilineVarcharPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Line breaks are kept. */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    const text = canvas.getByText(/Hot injection at 300 °C\./);
    await expect(text.textContent).toContain("\nShell grown");
    await expect(getComputedStyle(text).whiteSpace).toBe("pre-wrap");
  },
};

export const ViewEmpty: Story = {
  args: { ...args("empty"), mode: "view" },
};

/** On large screens the whole text is shown, without "Show more". */
export const ViewLongText: Story = {
  args: { ...args("longText"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Show more" }),
    ).toBeNull();
  },
};

/** On small screens long text collapses behind "Show more". */
export const ViewLongTextMobile: Story = {
  ...ViewLongText,
  globals: mobile,
  play: async ({ canvas, userEvent }) => {
    const toggle = await canvas.findByRole("button", { name: "Show more" });
    await userEvent.click(toggle);
    await expect(
      canvas.getByRole("button", { name: "Show less" }),
    ).toBeVisible();
  },
};

/** Short text has nothing to collapse, also on small screens. */
export const ViewShortTextMobile: Story = {
  args: { mode: "view" },
  globals: mobile,
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Show more" }),
    ).toBeNull();
  },
};

/**
 * HTML, e.g. from a property that used the legacy `Word Processor`, is shown
 * as text with its tags, never interpreted.
 */
export const ViewHtmlAsText: Story = {
  args: { ...args("html"), mode: "view" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(/<strong>300 °C<\/strong>/)).toBeVisible();
    await expect(canvasElement.querySelector("strong")).toBeNull();
  },
};

/** Creating an object: an empty input of three rows, no placeholder. */
export const EditEmpty: Story = {
  args: args("mandatoryEmpty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
    await expect(input).toHaveAttribute("rows", "3");
    await expect(input).not.toHaveAttribute("placeholder");
    await userEvent.type(input, "Line one{Enter}Line two");
    await expect(args.onChange).toHaveBeenLastCalledWith("Line one\nLine two");
  },
};

export const EditFilled: Story = {};

/** The input grows with its content instead of scrolling inside. */
export const EditLongText: Story = {
  args: args("longText"),
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>("textbox");
    await expect(input.scrollHeight).toBeLessThanOrEqual(
      input.clientHeight + 1,
    );
  },
};

/** Spell check is on: the value is prose, not a code. */
export const SpellCheck: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveAttribute("spellcheck", "true");
    await expect(input).toHaveAttribute("autocomplete", "off");
  },
};

export const WithPlaceholder: Story = {
  args: {
    ...args("empty"),
    placeholder: "Steps, observations, deviations from the protocol",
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
  args: { hint: "Write down any deviation from the standard protocol." },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...args("mandatoryEmpty"), error: "Required" },
};

/**
 * Only the edges of the whole text are trimmed; blank lines and indentation
 * inside it are kept.
 */
export const Trimming: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(
      input,
      "{Enter}  Step one{Enter}{Enter}  - detail{Enter}  ",
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "Step one\n\n  - detail",
    );
    await userEvent.tab();
    await expect(input).toHaveValue("Step one\n\n  - detail");
  },
};

/** Spaces and line breaks only mean unset. */
export const WhitespaceOnly: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "  {Enter}  ");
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

/** Pasted line breaks are kept (unlike VARCHAR, which joins the lines). */
export const PasteMultiline: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.paste("CdSe core\nZnS shell");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "CdSe core\nZnS shell",
    );
  },
};

/**
 * Stored Windows line breaks (CRLF) are shown unchanged and stay stored as
 * they are until the user edits the text; an edit commits LF only.
 */
export const EditCrlfStored: Story = {
  args: args("crlf"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.type(input, " Done.");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "Hot injection at 300 °C.\nShell grown with ZnS in 4 cycles. Done.",
    );
  },
};

/** A list stored in a single-value property: shown as text, with the error. */
export const ErrorInView: Story = {
  args: { ...args("invalid"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Step one,Step two")).toBeVisible();
    await expect(canvas.getByText(/is a list/)).toBeVisible();
  },
};

/** Leaving the field without typing commits nothing, as with VARCHAR. */
export const EditInvalidStored: Story = {
  args: args("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("Step one,Step two");
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** The lock icon stays next to the first line. */
export const ReadOnly: Story = {
  args: args("locked"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText(/high voltage on/)).toBeVisible();
    await expect(
      canvas.getByText(/^Not editable: a script in openBIS/),
    ).toBeInTheDocument();
  },
};

/** A one-line value lines up with the inputs of neighboring fields. */
export const ReadOnlySingleLine: Story = {
  args: args("lockedSingleLine"),
};

export const ReadOnlyEmpty: Story = {
  args: args("lockedEmpty"),
};

export const LongLabel: Story = {
  args: args("longLabel"),
};

/** The smallest width a MULTILINE_VARCHAR field must support. */
export const NarrowContainer: Story = {
  args: { ...args("longText"), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

/** The same width in view mode: the long unbroken word wraps. */
export const NarrowContainerView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, mode: "view" },
};

/** A value sent as a JSON number is read as its text. */
export const NativeRawValue: Story = {
  args: { ...args("native"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("42")).toBeVisible();
  },
};
