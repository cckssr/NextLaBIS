import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { fieldCaseArgs } from "../../../lib/mocks/fieldCases/fieldCase";
import { xmlCases } from "../../../lib/mocks/fieldCases/xmlCases";
import { PROPERTY_FIELD_MIN_WIDTH } from "../../../lib/properties/model";
import { xmlCodec } from "../../../lib/properties/codecs/xmlCodecs";
import { getCenterY, getTextLines } from "../base/storyTextLines";
import {
  XmlPropertyField,
  type XmlPropertyFieldProps,
} from "./XmlPropertyField.client";

const typical = fieldCaseArgs(xmlCases.typical, xmlCodec);
const storedSource = typical.value as string;
const mobile = { viewport: { value: "mobile1", isRotated: false } };

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: XmlPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <XmlPropertyField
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
  title: "Properties/Fields/XmlPropertyField",
  component: XmlPropertyField,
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
} satisfies Meta<typeof XmlPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The source with syntax colors, exactly as stored: indentation, comment
 * and entities unchanged.
 */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvasElement }) => {
    const source =
      canvasElement.querySelector<HTMLElement>("[data-xml-source]");
    await expect(source?.textContent).toBe(storedSource);
    await expect(getComputedStyle(source!).whiteSpace).toBe("pre-wrap");
    // Tag names, attributes and values are colored spans.
    await expect(source?.querySelectorAll("span").length).toBeGreaterThan(20);
  },
};

export const ViewEmpty: Story = {
  args: { ...fieldCaseArgs(xmlCases.empty, xmlCodec), mode: "view" },
};

/** XML stored on one line wraps instead of scrolling sideways. */
export const ViewSingleLine: Story = {
  args: { ...fieldCaseArgs(xmlCases.singleLine, xmlCodec), mode: "view" },
};

/**
 * Spreadsheet data as the ELN stores it: the basis field shows it raw (the
 * `Spreadsheet` widget comes later), and the long base64 word wraps.
 */
export const ViewSpreadsheetData: Story = {
  args: { ...fieldCaseArgs(xmlCases.spreadsheet, xmlCodec), mode: "view" },
  play: async ({ canvas, canvasElement }) => {
    // The text wraps before the copy button instead of running below it.
    const source = canvasElement.querySelector("[data-xml-source]")!;
    const copy = canvas.getByRole("button", { name: "Copy XML" });
    await expect(
      Math.max(...getTextLines(source).map((line) => line.right)),
    ).toBeLessThanOrEqual(copy.getBoundingClientRect().left);
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth,
    );
  },
};

/** On large screens the whole source is shown, without "Show more". */
export const ViewLongSource: Story = {
  args: { ...fieldCaseArgs(xmlCases.longSource, xmlCodec), mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Show more" }),
    ).toBeNull();
  },
};

/** On small screens a long source collapses behind "Show more". */
export const ViewLongSourceMobile: Story = {
  ...ViewLongSource,
  globals: mobile,
  play: async ({ canvas, userEvent }) => {
    const toggle = await canvas.findByRole("button", { name: "Show more" });
    await userEvent.click(toggle);
    await expect(
      canvas.getByRole("button", { name: "Show less" }),
    ).toBeVisible();
  },
};

/** Creating an object: an empty monospace input of three rows. */
export const EditEmpty: Story = {
  args: fieldCaseArgs(xmlCases.empty, xmlCodec),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
    await expect(input).toHaveAttribute("rows", "3");
    await expect(input).not.toHaveAttribute("placeholder");
    await expect(input).toHaveAttribute("spellcheck", "false");
    await userEvent.click(input);
    await userEvent.paste('<settings mode="fast"/>');
    await expect(args.onChange).toHaveBeenLastCalledWith(
      '<settings mode="fast"/>',
    );
  },
};

export const EditFilled: Story = {};

/**
 * Focusing and leaving the field writes nothing: the stored text is kept
 * byte for byte, also its trailing line break.
 */
export const EditKeepsStoredText: Story = {
  args: fieldCaseArgs(xmlCases.trailingNewline, xmlCodec),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(input).toHaveValue(args.value);
  },
};

export const Mandatory: Story = {
  args: fieldCaseArgs(xmlCases.mandatoryEmpty, xmlCodec),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: {
    ...fieldCaseArgs(xmlCases.empty, xmlCodec),
    hint: "Paste the export of the spectrometer software",
  },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: {
    ...fieldCaseArgs(xmlCases.mandatoryEmpty, xmlCodec),
    error: "Required",
  },
};

/**
 * Ill-formed input: the error with line and column appears on blur, the
 * form keeps the last valid value and learns the error through
 * `onValidationChange`. Fixing the input clears it while typing.
 */
export const InvalidInput: Story = {
  args: fieldCaseArgs(xmlCases.empty, xmlCodec),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.paste("<a><b></a>");
    const message =
      "Not well-formed XML: Expected </b>, found </a> (line 1, column 7)";
    await expect(canvas.queryByText(message)).toBeNull();
    await userEvent.tab();
    await expect(canvas.getByText(message)).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(message);

    await userEvent.clear(input);
    await userEvent.paste("<a><b/></a>");
    await expect(canvas.queryByText(message)).toBeNull();
    await expect(args.onChange).toHaveBeenLastCalledWith("<a><b/></a>");
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(null);
  },
};

/** The errors users run into most, one per line of the check. */
export const InvalidInputKinds: Story = {
  args: fieldCaseArgs(xmlCases.empty, xmlCodec),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox");
    const cases: [string, RegExp][] = [
      ["plain text", /Text before the root element/],
      ["<a/><b/>", /Only one root element is allowed/],
      ["<a>R&D</a>", /'&' must be written as &amp;/],
      ["<a>1 < 2</a>", /'<' must be written as &lt;/],
      ["<a x=1/>", /Attribute value must be in quotes/],
      ["<a>\n  <b>\n</a>", /Expected <\/b>, found <\/a> \(line 3, column 1\)/],
    ];
    for (const [text, error] of cases) {
      await userEvent.clear(input);
      await userEvent.click(input);
      await userEvent.paste(text);
      await userEvent.tab();
      await expect(canvas.getByText(error)).toBeVisible();
    }
  },
};

/** A stored value that is not well-formed: shown as is, with the error. */
export const ErrorInView: Story = {
  args: { ...fieldCaseArgs(xmlCases.notWellFormed, xmlCodec), mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/Expected <\/emission>, found <\/instrument>/),
    ).toBeVisible();
  },
};

/**
 * Edit mode starts with the ill-formed text and the error; leaving the
 * field without fixing it commits nothing.
 */
export const EditInvalidStored: Story = {
  args: fieldCaseArgs(xmlCases.notWellFormed, xmlCodec),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue(args.invalidValue);
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** A list in a single-value property is not XML. */
export const InvalidListStored: Story = {
  args: { ...fieldCaseArgs(xmlCases.listValue, xmlCodec), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/is a list, not XML/)).toBeVisible();
  },
};

/** XML has no native JSON form: a number is an invalid stored value. */
export const InvalidNativeRawValue: Story = {
  args: { ...fieldCaseArgs(xmlCases.nativeValue, xmlCodec), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Stored value is not XML")).toBeVisible();
  },
};

/** The lock icon is centered on the first line of the source. */
export const ReadOnly: Story = {
  args: fieldCaseArgs(xmlCases.locked, xmlCodec),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    const source = canvasElement.querySelector("[data-xml-source]")!;
    const lock = canvasElement.querySelector(".tabler-icon-lock")!;
    await expect(
      Math.abs(
        getCenterY(lock.getBoundingClientRect()) -
          getCenterY(getTextLines(source)[0]),
      ),
    ).toBeLessThan(1);
  },
};

export const ReadOnlyEmpty: Story = {
  args: fieldCaseArgs(xmlCases.lockedEmpty, xmlCodec),
};

export const LongLabel: Story = {
  args: fieldCaseArgs(xmlCases.mandatory, xmlCodec),
};

/** Emptying the input unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** The smallest width an XML field must support. */
export const NarrowContainer: Story = {
  args: { ...fieldCaseArgs(xmlCases.mandatory, xmlCodec), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

/** The same width in view mode: long lines and the base64 word wrap. */
export const NarrowContainerView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, mode: "view" },
};

/** Stands in for the clipboard, which headless test browsers deny. */
const writeText = fn(async () => {});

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

/** The copy button in the top-right corner copies the whole stored source. */
export const CopyInView: Story = {
  args: { mode: "view" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy XML" }));
    await expect(writeText).toHaveBeenCalledWith(storedSource);
    await expect(
      await canvas.findByRole("button", { name: "Copied" }),
    ).toBeVisible();
  },
};

/** In edit mode it copies the current input, also while it is invalid. */
export const CopyInEdit: Story = {
  args: fieldCaseArgs(xmlCases.empty, xmlCodec),
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Copy XML" });
    await expect(button).toBeDisabled();
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.paste("<a><b></a>");
    await userEvent.click(button);
    await expect(writeText).toHaveBeenCalledWith("<a><b></a>");
  },
};
