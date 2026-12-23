import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn, screen } from "storybook/test";

import {
  mockReferenceObjects,
  objectReferenceByIdentifier,
  objectReferenceInvalidNativeValues,
  objectReferenceInvalidValues,
  objectReferenceLongValues,
  objectReferenceUnresolvedValues,
  objectReferenceValues,
  objectReferenceWrongTypeValues,
} from "../../../lib/mocks/mockObjectReferences";
import {
  clipboardWriteText,
  stubClipboard,
} from "../../../lib/mocks/clipboardStub";
import { mockPropertyTypes } from "../../../lib/mocks/mockPropertyTypes";
import { rawToFieldState } from "../../../lib/properties/fieldState";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import { objectCodec } from "../../../lib/properties/objectCodecs";
import {
  ObjectPropertyField,
  type ObjectPropertyFieldProps,
} from "./ObjectPropertyField.client";

const precursor = mockPropertyTypes.PRECURSOR;
/** The label, with or without the required marker. */
const labelText = new RegExp(`^${precursor.label}`);

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: ObjectPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [invalidValue, setInvalidValue] = useState(args.invalidValue);
  const [error, setError] = useState(args.error);
  return (
    <ObjectPropertyField
      {...args}
      value={value}
      invalidValue={invalidValue}
      error={error}
      onChange={(next) => {
        setValue(next);
        setInvalidValue(undefined);
        // Picking an object resolves the error of an invalid stored value.
        if (invalidValue !== undefined) setError(undefined);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/ObjectPropertyField",
  component: ObjectPropertyField,
  args: {
    code: precursor.code,
    label: precursor.label,
    description: precursor.description,
    objectTypeCode: precursor.objectTypeCode,
    objects: mockReferenceObjects,
    ...rawToFieldState(
      objectCodec,
      objectReferenceValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
    mode: "edit",
    onChange: fn(),
    onBlur: fn(),
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
    objects: { control: false },
  },
  render: (args) => (
    <ControlledField
      key={`${args.mode}-${String(args.value)}-${args.invalidValue}`}
      {...args}
    />
  ),
  decorators: [
    (Story) => (
      <Box maw={480}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ObjectPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Code links to the object's page; name and identifier for context. */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "PRECURSOR_018" });
    await expect(link).toHaveAttribute(
      "href",
      "/object/20260110101500018-7018",
    );
    await expect(
      canvas.getByText("/LAB/QUANTUM_DOTS/PRECURSOR_018"),
    ).toBeVisible();
  },
};

/** Older data references by identifier; it resolves the same way. */
export const ViewByIdentifier: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      objectCodec,
      objectReferenceByIdentifier["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "PRECURSOR_017" }),
    ).toBeVisible();
  },
};

/**
 * Copy in view mode copies the permId, also when the stored reference is an
 * identifier (decision 31).
 */
export const CopyPermId: Story = {
  args: ViewByIdentifier.args,
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Copy ${args.label}` }),
    );
    await expect(clipboardWriteText).toHaveBeenCalledWith(
      "20260110101500017-7017",
    );
  },
};

export const ViewEmpty: Story = {
  args: { mode: "view", value: null },
};

/** Creating an object: empty picker; the placeholder names the type. */
export const EditEmpty: Story = {
  args: { value: null, mandatory: true },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText(labelText);
    await expect(input).toHaveAttribute(
      "placeholder",
      "Search PRECURSOR_SOLUTION objects",
    );
    await userEvent.click(input);
    // Only objects of the allowed type are offered.
    await expect(
      await screen.findByRole("option", { name: /PRECURSOR_017/ }),
    ).toBeVisible();
    await expect(
      screen.queryByRole("option", { name: /QD_B1_001/ }),
    ).toBeNull();
  },
};

/** Enter confirms the only remaining match without arrow keys. */
export const EnterConfirmsSingleMatch: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText);
    await userEvent.type(input, "zinc{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "20260111093000019-7019",
    );
    await expect(screen.queryByRole("option")).toBeNull();
  },
};

/** Arrow-key highlight keeps the option text readable (light fill from the theme). */
export const KeyboardHighlight: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText(labelText));
    await userEvent.keyboard("{ArrowDown}");
    const option = await screen.findByRole("option", {
      name: /PRECURSOR_017/,
    });
    await expect(option).toHaveAttribute("data-combobox-selected", "true");
    // Light fill (gray.2) with normal text, set in the theme for every Select.
    const style = getComputedStyle(option);
    await expect(style.backgroundColor).toBe("rgb(233, 236, 239)");
    await expect(style.color).not.toBe("rgb(255, 255, 255)");
  },
};

export const EditFilled: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText(labelText)).toHaveValue("PRECURSOR_018");
  },
};

/** Search matches code, name, identifier and permId; picking sets the permId. */
export const SearchAndPick: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText);
    await userEvent.type(input, "zinc");
    const option = await screen.findByRole("option", { name: /PRECURSOR_019/ });
    await expect(
      screen.queryByRole("option", { name: /PRECURSOR_017/ }),
    ).toBeNull();
    await userEvent.click(option);
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "20260111093000019-7019",
    );
    await expect(input).toHaveValue("PRECURSOR_019");
  },
};

/** A search without match says so instead of showing an empty list. */
export const NothingFound: Story = {
  args: { value: null },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(labelText), "QD_B1_001");
    await expect(await screen.findByText("No matching objects")).toBeVisible();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Emptying the input and leaving it unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText);
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(input).toHaveValue("");
  },
};

export const Mandatory: Story = {
  args: { mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText(labelText)).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: { hint: "The solution the cadmium came from" },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { value: null, mandatory: true, error: "Required" },
};

/**
 * A stored reference to an object that is gone or not visible: shown as
 * text with the error.
 */
export const UnresolvedInView: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      objectCodec,
      objectReferenceUnresolvedValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("20250101000000099-9999")).toBeVisible();
    await expect(canvas.getByText(/Object not found/)).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
    // A value shown with an error is not offered for copying (decision 31).
    await expect(canvas.queryByRole("button", { name: /^Copy/ })).toBeNull();
  },
};

/**
 * An unresolved stored reference stays selected as text, with the error,
 * until the user picks an object.
 */
export const EditUnresolvedStored: Story = {
  args: rawToFieldState(
    objectCodec,
    objectReferenceUnresolvedValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  ),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText);
    await expect(input).toHaveValue("20250101000000099-9999");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(canvas.getByText(/20250101000000099-9999/)).toBeVisible();
    await userEvent.click(input);
    await userEvent.click(
      await screen.findByRole("option", { name: /PRECURSOR_017/ }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "20260110101500017-7017",
    );
    await expect(canvas.queryByText(/Object not found/)).toBeNull();
  },
};

/** The stored object exists but is not of the property's object type. */
export const WrongObjectType: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      objectCodec,
      objectReferenceWrongTypeValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(
        "QD_B1_001 is a QUANTUM_DOT_SAMPLE, expected a PRECURSOR_SOLUTION",
      ),
    ).toBeVisible();
  },
};

/** A stored value that is no reference at all does not parse. */
export const ErrorInView: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      objectCodec,
      objectReferenceInvalidValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/is not an object reference/)).toBeVisible();
  },
};

/** In edit mode it stays selected as text, with the error, until replaced. */
export const EditInvalidStored: Story = {
  args: rawToFieldState(
    objectCodec,
    objectReferenceInvalidValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  ),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).not.toHaveValue("");
    await userEvent.click(input);
    await userEvent.click(
      await screen.findByRole("option", { name: /PRECURSOR_017/ }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "20260110101500017-7017",
    );
    await expect(canvas.queryByText(/is not an object reference/)).toBeNull();
  },
};

/** A number instead of a string: references are always text. */
export const InvalidNativeRawValue: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      objectCodec,
      objectReferenceInvalidNativeValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
  },
};

/** Without `objectTypeCode` every object is offered. */
export const AnyObjectType: Story = {
  args: { value: null, objectTypeCode: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText(labelText));
    await expect(
      await screen.findByRole("option", { name: /SPECTROMETER_01/ }),
    ).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.getByRole("link", { name: "PRECURSOR_018" }),
    ).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { readOnly: true, value: null },
};

export const LongLabel: Story = {
  args: {
    label:
      "Precursor solution the batch was synthesized from (cadmium source, see protocol)",
    mandatory: true,
  },
};

/** Long code, name and identifier wrap instead of overflowing. */
export const LongValue: Story = {
  args: {
    mode: "view",
    ...rawToFieldState(
      objectCodec,
      objectReferenceLongValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
    ),
  },
};

/** The smallest width an OBJECT field ("wide") must support. */
export const NarrowContainer: Story = {
  args: rawToFieldState(
    objectCodec,
    objectReferenceLongValues["QUANTUM_DOT_SAMPLE.PRECURSOR"],
  ),
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.wide}>
        <Story />
      </Box>
    ),
  ],
};

export const NarrowContainerView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, mode: "view" },
};
