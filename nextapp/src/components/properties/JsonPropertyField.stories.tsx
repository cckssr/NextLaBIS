import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  jsonFormattedValue,
  jsonInvalidValue,
  jsonLongValue,
  jsonNativeListValue,
  jsonPrecisionValue,
} from "../../lib/mocks/mockJsonValues";
import {
  mockPropertyTypes,
  quantumDotValues,
} from "../../lib/mocks/mockPropertyTypes";
import { rawToFieldState } from "../../lib/properties/fieldState";
import { jsonCodec } from "../../lib/properties/jsonCodecs";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../lib/properties/model";
import {
  JsonPropertyField,
  type JsonPropertyFieldProps,
} from "./JsonPropertyField.client";

const settings = mockPropertyTypes.MEASUREMENT_SETTINGS;
const storedValue = quantumDotValues.MEASUREMENT_SETTINGS as string;

/** Stands in for the clipboard, which headless test browsers deny. */
const writeText = fn<(text: string) => Promise<void>>(async () => {});
function stubClipboard() {
  writeText.mockClear();
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  return () => {
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else delete (navigator as { clipboard?: Clipboard }).clipboard;
  };
}

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: JsonPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <JsonPropertyField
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
  title: "Properties/JsonPropertyField",
  component: JsonPropertyField,
  args: {
    code: settings.code,
    label: settings.label,
    ...rawToFieldState(jsonCodec, quantumDotValues.MEASUREMENT_SETTINGS),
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
      <Box maw={720}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof JsonPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A minified stored value is shown formatted; the stored text is unchanged. */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    const code = canvas.getByText(/"integrationTimeMs": 200/);
    await expect(code.textContent).toContain('\n  "filters": [\n    "LP450"');
  },
};

export const ViewEmpty: Story = {
  args: { mode: "view", value: null },
};

/** A long document collapses behind "Show more". */
export const ViewLongDocument: Story = {
  args: { mode: "view", ...rawToFieldState(jsonCodec, jsonLongValue) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show more" }),
    );
    await expect(
      canvas.getByRole("button", { name: "Show less" }),
    ).toBeVisible();
  },
};

/** "Copy JSON" copies the whole document as shown, also when collapsed. */
export const CopyInView: Story = {
  args: { mode: "view", ...rawToFieldState(jsonCodec, jsonLongValue) },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy JSON" }));
    await expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0][0];
    await expect(JSON.parse(copied)).toEqual(JSON.parse(jsonLongValue));
    await expect(copied).toContain('\n  "instrument": {');
    await expect(
      await canvas.findByRole("button", { name: "Copied" }),
    ).toBeVisible();
  },
};

/** In edit mode "Copy JSON" copies the current text, also if invalid. */
export const CopyInEdit: Story = {
  args: { value: null },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    const copy = canvas.getByRole("button", { name: "Copy JSON" });
    await expect(copy).toBeDisabled();
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.paste('{"a": ');
    await userEvent.click(copy);
    await expect(writeText).toHaveBeenLastCalledWith('{"a": ');
  },
};

/** Creating an object: an empty input with an example as placeholder. */
export const EditEmpty: Story = {
  args: { value: null, mandatory: true },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: settings.label });
    await expect(input).toHaveAttribute(
      "placeholder",
      'e.g. {"excitationNm": 405}',
    );
    await expect(
      canvas.getByRole("button", { name: "Format JSON" }),
    ).toBeDisabled();
    await userEvent.click(input);
    await userEvent.paste('{"excitationNm":405}');
    await expect(args.onChange).toHaveBeenLastCalledWith(
      '{"excitationNm":405}',
    );
  },
};

/**
 * A stored value is shown as stored. Focusing and leaving the field writes
 * nothing: there is no format on blur.
 */
export const EditFilled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue(storedValue);
    await userEvent.click(input);
    await userEvent.tab();
    await expect(input).toHaveValue(storedValue);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** "Format JSON" re-indents the text and commits it as an edit. */
export const FormatAction: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole("button", { name: "Format JSON" });
    await userEvent.click(button);
    await expect(canvas.getByRole("textbox")).toHaveValue(jsonFormattedValue);
    await expect(args.onChange).toHaveBeenLastCalledWith(jsonFormattedValue);
    await expect(button).toBeDisabled();
  },
};

/**
 * Formatting moves only whitespace: `1.0`, `5e2`, an integer beyond 2^53
 * and punctuation inside strings stay exactly as written (`JSON.parse`
 * would change all of them).
 */
export const FormatKeepsNumbers: Story = {
  args: rawToFieldState(jsonCodec, jsonPrecisionValue),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Format JSON" }));
    const expected =
      '{\n  "gain": 1.0,\n  "exposureUs": 5e2,\n  "frameCounter": 9007199254740993,\n  "label": "a, b: {c}"\n}';
    await expect(args.onChange).toHaveBeenLastCalledWith(expected);
  },
};

/** An already formatted value has nothing to format. */
export const AlreadyFormatted: Story = {
  args: rawToFieldState(jsonCodec, jsonFormattedValue),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Format JSON" }),
    ).toBeDisabled();
  },
};

/** The input grows with its content instead of scrolling inside. */
export const EditLongDocument: Story = {
  args: rawToFieldState(
    jsonCodec,
    JSON.stringify(JSON.parse(jsonLongValue), null, 2),
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>("textbox");
    await expect(input.scrollHeight).toBeLessThanOrEqual(
      input.clientHeight + 1,
    );
  },
};

/**
 * Invalid JSON: no error while typing until the first blur, then the error
 * names line and column and updates while typing. `onChange` keeps the last
 * valid value; `onValidationChange` reports the error.
 */
export const InvalidInput: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.paste('{"a": 1,\n "b": }');
    await expect(canvas.queryByText(/Invalid JSON/)).toBeNull();
    await userEvent.tab();
    await expect(
      canvas.getByText("Invalid JSON at line 2, column 7: expected a value"),
    ).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      "Invalid JSON at line 2, column 7: expected a value",
    );
    await expect(
      canvas.getByRole("button", { name: "Format JSON" }),
    ).toBeDisabled();

    await userEvent.clear(input);
    await userEvent.paste('{"a": 1,\n "b": 2}');
    await expect(canvas.queryByText(/Invalid JSON/)).toBeNull();
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(null);
    await expect(args.onChange).toHaveBeenLastCalledWith('{"a": 1,\n "b": 2}');
  },
};

/** A text that ends too early says so instead of naming a position. */
export const UnfinishedInput: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.paste('{"filters": ["LP450"');
    await userEvent.tab();
    await expect(
      canvas.getByText(
        "Invalid JSON: the text ends too early, expected ',' or ']'",
      ),
    ).toBeVisible();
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
  args: { hint: "Settings as exported by the spectrometer software." },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { value: null, mandatory: true, error: "Required" },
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

/** Invalid stored JSON is shown as stored, with its error. */
export const ErrorInView: Story = {
  args: { mode: "view", ...rawToFieldState(jsonCodec, jsonInvalidValue) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(jsonInvalidValue)).toBeVisible();
    await expect(
      canvas.getByText(/Invalid JSON at line 1, column 2/),
    ).toBeVisible();
  },
};

/**
 * Edit mode starts with the invalid stored text and its error; leaving the
 * field without fixing it writes nothing.
 */
export const EditInvalidStored: Story = {
  args: rawToFieldState(jsonCodec, jsonInvalidValue),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue(jsonInvalidValue);
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(canvas.getByText(/Invalid JSON/)).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText(/"excitationNm": 405/)).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { readOnly: true, value: null },
};

export const LongLabel: Story = {
  args: {
    label:
      "Measurement settings exported from the spectrometer control software",
    mandatory: true,
  },
};

/** The smallest width a JSON field ("full") must support. */
export const NarrowContainer: Story = {
  args: {
    mandatory: true,
    error: "Required",
    ...rawToFieldState(jsonCodec, jsonPrecisionValue),
  },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.full}>
        <Story />
      </Box>
    ),
  ],
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  },
};

/** The same width in view mode: long lines wrap. */
export const NarrowContainerView: Story = {
  ...NarrowContainer,
  args: {
    ...NarrowContainer.args,
    mode: "view",
    ...rawToFieldState(jsonCodec, jsonLongValue),
  },
};

/** A JSON array sent as a native list is read as JSON text. */
export const NativeRawValue: Story = {
  args: { mode: "view", ...rawToFieldState(jsonCodec, jsonNativeListValue) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/405,\s+532,\s+633/)).toBeVisible();
  },
};
