import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  jsonFormattedValue,
  jsonInvalidValue,
  jsonLongValue,
} from "../../../lib/mocks/mockJsonValues";
import { fieldCaseArgs } from "../../../lib/mocks/fieldCases/fieldCase";
import { jsonCases } from "../../../lib/mocks/fieldCases/jsonCases";
import { jsonCodec } from "../../../lib/properties/codecs/jsonCodecs";
import { PROPERTY_FIELD_MIN_WIDTH } from "../../../lib/properties/model";
import { getCenterY, getTextLines } from "../base/storyTextLines";
import {
  JsonPropertyField,
  type JsonPropertyFieldProps,
} from "./JsonPropertyField.client";

const typical = fieldCaseArgs(jsonCases.typical, jsonCodec);
const storedValue = typical.value as string;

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
  title: "Properties/Fields/JsonPropertyField",
  component: JsonPropertyField,
  args: {
    ...typical,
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
  args: { ...fieldCaseArgs(jsonCases.empty, jsonCodec), mode: "view" },
};

/** A long document collapses behind "Show more". */
export const ViewLongDocument: Story = {
  args: { ...fieldCaseArgs(jsonCases.longDocument, jsonCodec), mode: "view" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show more" }),
    );
    await expect(
      canvas.getByRole("button", { name: "Show less" }),
    ).toBeVisible();
  },
};

/** "Copy JSON" copies the stored text, not the formatted view, also when collapsed. */
export const CopyInView: Story = {
  args: { ...fieldCaseArgs(jsonCases.longDocument, jsonCodec), mode: "view" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy JSON" }));
    await expect(writeText).toHaveBeenCalledTimes(1);
    await expect(writeText).toHaveBeenCalledWith(jsonLongValue);
    await expect(
      await canvas.findByRole("button", { name: "Copied" }),
    ).toBeVisible();
  },
};

/** In edit mode "Copy JSON" copies the current text, also if invalid. */
export const CopyInEdit: Story = {
  args: fieldCaseArgs(jsonCases.empty, jsonCodec),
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
  args: fieldCaseArgs(jsonCases.mandatoryEmpty, jsonCodec),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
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
  args: fieldCaseArgs(jsonCases.preciseNumbers, jsonCodec),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Format JSON" }));
    const expected =
      '{\n  "gain": 1.0,\n  "exposureUs": 5e2,\n  "frameCounter": 9007199254740993,\n  "label": "a, b: {c}"\n}';
    await expect(args.onChange).toHaveBeenLastCalledWith(expected);
  },
};

/** An already formatted value has nothing to format. */
export const AlreadyFormatted: Story = {
  args: fieldCaseArgs(jsonCases.formatted, jsonCodec),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Format JSON" }),
    ).toBeDisabled();
  },
};

/** The input grows with its content instead of scrolling inside. */
export const EditLongDocument: Story = {
  args: fieldCaseArgs(jsonCases.longFormattedDocument, jsonCodec),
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
  args: fieldCaseArgs(jsonCases.empty, jsonCodec),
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
  args: fieldCaseArgs(jsonCases.empty, jsonCodec),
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
  args: fieldCaseArgs(jsonCases.mandatory, jsonCodec),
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
  args: {
    ...fieldCaseArgs(jsonCases.mandatoryEmpty, jsonCodec),
    error: "Required",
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

/** Invalid stored JSON is shown as stored, with its error. */
export const ErrorInView: Story = {
  args: { ...fieldCaseArgs(jsonCases.invalid, jsonCodec), mode: "view" },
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
  args: fieldCaseArgs(jsonCases.invalid, jsonCodec),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue(jsonInvalidValue);
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(canvas.getByText(/Invalid JSON/)).toBeVisible();
  },
};

/** The lock icon is centered on the first line of the document. */
export const ReadOnly: Story = {
  args: fieldCaseArgs(jsonCases.locked, jsonCodec),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    const document = canvas.getByText(/"excitationNm": 405/);
    await expect(document).toBeVisible();
    const lock = canvasElement.querySelector(".tabler-icon-lock")!;
    await expect(
      Math.abs(
        getCenterY(lock.getBoundingClientRect()) -
          getCenterY(getTextLines(document)[0]),
      ),
    ).toBeLessThan(1);
  },
};

export const ReadOnlyEmpty: Story = {
  args: fieldCaseArgs(jsonCases.lockedEmpty, jsonCodec),
};

export const LongLabel: Story = {
  args: fieldCaseArgs(jsonCases.mandatory, jsonCodec),
};

/** The smallest width a JSON field must support. */
export const NarrowContainer: Story = {
  args: { ...fieldCaseArgs(jsonCases.mandatory, jsonCodec), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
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
    ...fieldCaseArgs(jsonCases.longDocument, jsonCodec),
    mode: "view",
  },
};

/** A JSON array sent as a native list is read as JSON text. */
export const NativeRawValue: Story = {
  args: { ...fieldCaseArgs(jsonCases.nativeList, jsonCodec), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/405,\s+532,\s+633/)).toBeVisible();
  },
};
