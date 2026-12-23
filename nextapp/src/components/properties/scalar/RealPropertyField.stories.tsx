import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box, Code, Table } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import {
  mockPropertyTypes,
  propertyEdgeCaseValues,
  propertyEdgeCaseValuesNative,
  propertyInvalidValues,
  quantumDotValues,
} from "../../../lib/mocks/mockPropertyTypes";
import {
  clipboardWriteText,
  stubClipboard,
} from "../../../lib/mocks/clipboardStub";
import { rawToFieldState } from "../../../lib/properties/fieldState";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import {
  NUMBER_ERRORS,
  formatNumberForDisplay,
  parseNumberInput,
} from "../../../lib/properties/numberFormat";
import { realCodec } from "../../../lib/properties/numericCodecs";
import {
  RealPropertyField,
  type RealPropertyFieldProps,
} from "./RealPropertyField.client";

const wavelength = mockPropertyTypes.EMISSION_WAVELENGTH_NM;
const quantumYield = mockPropertyTypes.PHOTOLUMINESCENCE_QY;
const mobility = mockPropertyTypes.CARRIER_MOBILITY;

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: RealPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <RealPropertyField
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
  title: "Properties/RealPropertyField",
  component: RealPropertyField,
  args: {
    code: wavelength.code,
    label: wavelength.label,
    description: wavelength.description,
    ...rawToFieldState(
      realCodec,
      quantumDotValues["QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM"],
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
} satisfies Meta<typeof RealPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

const mobilityArgs = {
  code: mobility.code,
  label: mobility.label,
  description: undefined,
};

export const View: Story = {
  args: { mode: "view" },
};

export const ViewEmpty: Story = {
  args: { mode: "view", value: null },
};

/** Very small values as powers of ten, never rounded. */
export const ViewSmall: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      realCodec,
      propertyEdgeCaseValues["QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1.2 × 10⁻⁸")).toBeVisible();
  },
};

/** Very large values as powers of ten, all digits kept. */
export const ViewLarge: Story = {
  args: {
    ...mobilityArgs,
    mode: "view",
    ...rawToFieldState(
      realCodec,
      propertyEdgeCaseValues["QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("6.02214076 × 10²³")).toBeVisible();
  },
};

/** Thousands grouped with narrow spaces; decimals are not grouped. */
export const ViewGrouped: Story = {
  args: { mode: "view", value: 1588000.5 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("1\u202F588\u202F000.5", {
        normalizer: (text) => text.trim(),
      }),
    ).toBeVisible();
  },
};

/** Creating an object: "," works as decimal separator; blur shows "1.5". */
export const EditEmpty: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: wavelength.label });
    await expect(input).toHaveAttribute("placeholder", "e.g. 1.5e-3");
    await userEvent.type(input, "1,5");
    await expect(args.onChange).toHaveBeenLastCalledWith(1.5);
    await userEvent.tab();
    await expect(input).toHaveValue("1.5");
  },
};

export const EditFilled: Story = {};

export const Mandatory: Story = {
  args: { mandatory: true },
};

export const WithHint: Story = {
  args: { hint: "Peak position at 25 °C" },
};

export const ErrorState: Story = {
  name: "Error",
  args: { value: null, mandatory: true, error: "Required" },
};

/** Clearing the input unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** Scientific notation with e or E. */
export const ScientificInput: Story = {
  args: { ...mobilityArgs, value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "1.5e-3");
    await expect(args.onChange).toHaveBeenLastCalledWith(0.0015);
    await userEvent.clear(input);
    await userEvent.type(input, "6.02E23");
    await expect(args.onChange).toHaveBeenLastCalledWith(6.02e23);
  },
};

/** What view mode shows can be pasted back: "6.022 × 10²³". */
export const PasteFromView: Story = {
  args: { ...mobilityArgs, value: null },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.paste("6.022 × 10²³");
    await expect(args.onChange).toHaveBeenLastCalledWith(6.022e23);
  },
};

/**
 * German display locale: "," as decimal separator in view mode, also in
 * powers of ten. Grouping stays a narrow space in every locale.
 */
export const ViewGermanLocale: Story = {
  args: { mode: "view", value: 1588000.5 },
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("1\u202F588\u202F000,5", {
        normalizer: (text) => text.trim(),
      }),
    ).toBeVisible();
  },
};

export const ViewSmallGermanLocale: Story = {
  ...ViewSmall,
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1,2 × 10⁻⁸")).toBeVisible();
  },
};

/**
 * German display locale in edit mode: "." is still accepted, blur rewrites
 * the input with ",", and view text pastes back.
 */
export const EditGermanLocale: Story = {
  args: { value: null },
  globals: { locale: "de-DE" },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: wavelength.label });
    await expect(input).toHaveAttribute("placeholder", "e.g. 1,5e-3");
    await userEvent.type(input, "1.5");
    await expect(args.onChange).toHaveBeenLastCalledWith(1.5);
    await userEvent.tab();
    await expect(input).toHaveValue("1,5");
    await userEvent.clear(input);
    await userEvent.paste("1,2 × 10⁻⁸");
    await expect(args.onChange).toHaveBeenLastCalledWith(1.2e-8);
  },
};

/** "." and "," in one number is ambiguous and rejected. */
export const BothSeparators: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("textbox"), "1.234,5");
    await userEvent.tab();
    await expect(canvas.getByText(NUMBER_ERRORS.twoSeparators)).toBeVisible();
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      NUMBER_ERRORS.twoSeparators,
    );
  },
};

export const InvalidInput: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "approx. 595");
    await userEvent.tab();
    await expect(canvas.getByText(NUMBER_ERRORS.real)).toBeVisible();
  },
};

/** A stored "0,87" is not machine format: shown as is, with the error. */
export const ErrorInView: Story = {
  args: {
    code: quantumYield.code,
    label: quantumYield.label,
    description: quantumYield.description,
    mode: "view",
    ...rawToFieldState(
      realCodec,
      propertyInvalidValues["QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("0,87")).toBeVisible();
    await expect(canvas.getByText(/is not a number/)).toBeVisible();
  },
};

/**
 * Editing the stored "0,87": the input starts with it. Leaving the field
 * without typing keeps the stored value, although the text would parse;
 * only an edit writes it.
 */
export const EditInvalidStored: Story = {
  args: {
    code: quantumYield.code,
    label: quantumYield.label,
    description: quantumYield.description,
    ...rawToFieldState(
      realCodec,
      propertyInvalidValues["QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY"],
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("0,87");
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onBlur).toHaveBeenCalled();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onValidationChange).not.toHaveBeenCalled();
    await expect(input).toHaveValue("0,87");

    await userEvent.type(input, "5");
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(0.875);
    await expect(input).toHaveValue("0.875");
  },
};

/**
 * Emptying the input unsets an invalid stored value. The form has to hear of
 * it, although `value` was `null` all along.
 */
export const ClearInvalidStored: Story = {
  args: {
    code: quantumYield.code,
    label: quantumYield.label,
    description: quantumYield.description,
    ...rawToFieldState(
      realCodec,
      propertyInvalidValues["QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM"],
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("n/a");
    await userEvent.clear(input);
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
};

export const ReadOnlyEmpty: Story = {
  args: { readOnly: true, value: null },
};

export const LongLabel: Story = {
  args: {
    code: quantumYield.code,
    label: quantumYield.label,
    description: quantumYield.description,
    mandatory: true,
    ...rawToFieldState(
      realCodec,
      quantumDotValues["QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY"],
    ),
  },
};

/** The smallest width a REAL field ("narrow") must support. */
export const NarrowContainer: Story = {
  args: { value: null, mandatory: true, error: NUMBER_ERRORS.real },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.narrow}>
        <Story />
      </Box>
    ),
  ],
};

/** A value sent as a JSON number instead of a string parses the same. */
export const NativeRawValue: Story = {
  args: {
    ...mobilityArgs,
    mode: "view",
    ...rawToFieldState(
      realCodec,
      propertyEdgeCaseValuesNative["QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY"],
    ),
  },
};

const inputFormats: [input: string, parsed: string][] = [
  ["595", "595"],
  ["1,5", "1.5"],
  ["1.5", "1.5"],
  ["-0.25", "-0.25"],
  ["\u22120.25", "-0.25"],
  ["1 588 000", "1588000"],
  ["1.5e-3", "0.0015"],
  ["1.5E-3", "0.0015"],
  ["1.5×10^-3", "0.0015"],
  ["1.5 x 10^-3", "0.0015"],
  ["6.022 × 10²³", "6.022e+23"],
  [".5", "0.5"],
  ["1.234,5", NUMBER_ERRORS.twoSeparators],
  ["1.2.3", NUMBER_ERRORS.real],
  ["approx. 5", NUMBER_ERRORS.real],
  ["1e999", NUMBER_ERRORS.tooLarge],
];

function describeParse(input: string) {
  const result = parseNumberInput(input);
  if (!result.ok) return { parsed: result.error, view: "" };
  if (result.value === null) return { parsed: "unset", view: "" };
  return {
    parsed: String(result.value),
    view: formatNumberForDisplay(result.value),
  };
}

/**
 * Reference of what the REAL input accepts and how view mode shows the
 * result. The play function checks every row.
 */
export const InputFormats: Story = {
  decorators: [
    (Story) => (
      <Box maw={640}>
        <Story />
      </Box>
    ),
  ],
  render: () => (
    <Table striped withTableBorder>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Typed or pasted</Table.Th>
          <Table.Th>Parsed value</Table.Th>
          <Table.Th>View mode</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {inputFormats.map(([input]) => {
          const { parsed, view } = describeParse(input);
          return (
            <Table.Tr key={input} data-testid="format-row">
              <Table.Td>
                <Code>{input}</Code>
              </Table.Td>
              <Table.Td>{parsed}</Table.Td>
              <Table.Td>{view}</Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </Table>
  ),
  play: async ({ canvas }) => {
    const rows = canvas.getAllByTestId("format-row");
    await expect(rows).toHaveLength(inputFormats.length);
    for (const [index, [, expected]] of inputFormats.entries()) {
      await expect(rows[index].children[1]).toHaveTextContent(expected);
    }
  },
};

/**
 * Copy in view mode copies the stored number, not the German display text,
 * so it pastes into any tool (decision 31).
 */
export const CopyStoredValue: Story = {
  args: { mode: "view", value: 1588000.5 },
  globals: { locale: "de-DE" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Copy ${args.label}` }),
    );
    await expect(clipboardWriteText).toHaveBeenCalledWith("1588000.5");
  },
};
