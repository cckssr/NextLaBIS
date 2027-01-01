import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { clipboardWriteText, stubClipboard } from "@/lib/mocks/clipboardStub";
import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "@/lib/mocks/fieldCases/fieldCase";
import { objectCases } from "@/lib/mocks/fieldCases/objectCases";
import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { ObjectSearchQuery } from "@/lib/objects/model";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { HIDDEN_LINK_ERRORS } from "@/lib/openbis/findHiddenLinks";
import { objectCodec } from "@/lib/properties/codecs/objectCodecs";
import {
  ObjectPropertyField,
  type ObjectPropertyFieldProps,
} from "./ObjectPropertyField.client";
import { OBJECT_SEARCH_TEXTS } from "./useObjectSearch";

/** The case's field props, with the object type its property allows. */
function caseArgs(fieldCase: PropertyFieldCase) {
  return {
    ...fieldCaseArgs(fieldCase, objectCodec),
    objectTypeCode: fieldCase.assignment.propertyType.objectTypeCode,
  };
}

/** The label, with or without the required marker. */
const labelText = (label: string) =>
  new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: ObjectPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [invalidValue, setInvalidValue] = useState(args.invalidValue);
  const [error, setError] = useState(args.error);
  const [objects, setObjects] = useState(args.objects);
  return (
    <ObjectPropertyField
      {...args}
      value={value}
      invalidValue={invalidValue}
      error={error}
      objects={objects}
      onPick={(object) => setObjects([...objects, object])}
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
  title: "Properties/Fields/ObjectPropertyField",
  component: ObjectPropertyField,
  args: {
    ...caseArgs(objectCases.typical),
    objects: allMockReferenceObjects,
    onSearch: fn(async (query: ObjectSearchQuery) => searchObjectsMock(query)),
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
  args: { ...caseArgs(objectCases.byIdentifier), mode: "view" },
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
  args: { ...caseArgs(objectCases.empty), mode: "view" },
};

/** Creating an object: empty picker; the placeholder names the type. */
export const EditEmpty: Story = {
  args: caseArgs(objectCases.mandatoryEmpty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText(args.label));
    await expect(input).toHaveAttribute(
      "placeholder",
      "Search TENSILE_TEST_PIECE objects",
    );
    await userEvent.click(input);
    // Only objects of the allowed type are offered.
    const options = await screen.findAllByRole("option");
    await expect(options[0]).toBeVisible();
    await expect(
      screen.queryByRole("option", { name: /QD_B1_001/ }),
    ).toBeNull();
  },
};

/**
 * Enter confirms the only match without arrow keys, also if the search has not
 * finished: a barcode scanner sends it right after the text.
 */
export const EnterConfirmsSingleMatch: Story = {
  args: {
    ...caseArgs(objectCases.empty),
    onSearch: fn(async (query: ObjectSearchQuery) => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return searchObjectsMock(query);
    }),
  },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText(args.label));
    await userEvent.type(input, "zinc{Enter}");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith("20260111093000019-7019"),
    );
    await expect(input).toHaveValue("PRECURSOR_019");
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
  },
};

/** Arrow-key highlight keeps the option text readable (light fill from the theme). */
export const KeyboardHighlight: Story = {
  args: caseArgs(objectCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByLabelText(labelText(args.label)));
    await screen.findByRole("option", { name: /PRECURSOR_017/ });
    await userEvent.keyboard("{ArrowDown}");
    const [option] = screen.getAllByRole("option");
    await expect(option).toHaveAttribute("data-combobox-selected", "true");
    // Light fill (gray.2) with normal text, set in the theme for every Select.
    const style = getComputedStyle(option);
    await expect(style.backgroundColor).toBe("rgb(233, 236, 239)");
    await expect(style.color).not.toBe("rgb(255, 255, 255)");
  },
};

export const EditFilled: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByLabelText(labelText(args.label))).toHaveValue(
      "PRECURSOR_018",
    );
  },
};

/** Search matches code, name, identifier and permId; picking sets the permId. */
export const SearchAndPick: Story = {
  args: caseArgs(objectCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText(args.label));
    await userEvent.type(input, "zinc");
    const option = await screen.findByRole("option", { name: /PRECURSOR_019/ });
    await waitFor(() =>
      expect(
        screen.queryByRole("option", { name: /PRECURSOR_017/ }),
      ).toBeNull(),
    );
    await userEvent.click(option);
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "20260111093000019-7019",
    );
    await expect(input).toHaveValue("PRECURSOR_019");
  },
};

/** A search without match says so instead of showing an empty list. */
export const NothingFound: Story = {
  args: caseArgs(objectCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(
      canvas.getByLabelText(labelText(args.label)),
      "QD_B1_001",
    );
    await expect(await screen.findByText("No matching objects")).toBeVisible();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** A failed search is not taken for one without matches. */
export const SearchFailed: Story = {
  args: {
    ...caseArgs(objectCases.empty),
    onSearch: fn(() => Promise.reject(new Error("No connection"))),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByLabelText(labelText(args.label)));
    await expect(
      await canvas.findByText(OBJECT_SEARCH_TEXTS.failed),
    ).toBeVisible();
  },
};

/** Emptying the input and leaving it unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText(args.label));
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(input).toHaveValue("");
  },
};

export const Mandatory: Story = {
  args: caseArgs(objectCases.mandatory),
  play: async ({ canvas, args }) => {
    await expect(canvas.getByLabelText(labelText(args.label))).toHaveAttribute(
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
  args: { ...caseArgs(objectCases.mandatoryEmpty), error: "Required" },
};

/**
 * A stored reference to an object that is gone or not visible: shown as
 * text with the error.
 */
export const UnresolvedInView: Story = {
  args: { ...caseArgs(objectCases.unresolved), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("20250101000000099-9999")).toBeVisible();
    await expect(canvas.getByText(/Object not found/)).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
    // A value shown with an error is not offered for copying (decision 31).
    await expect(canvas.queryByRole("button", { name: /^Copy/ })).toBeNull();
  },
};

/**
 * The field looks unset, but openBIS links to an object the user cannot see.
 * Saving is refused, because it would remove that link.
 */
export const HiddenLink: Story = {
  args: {
    ...caseArgs(objectCases.empty),
    error: HIDDEN_LINK_ERRORS.hidden([
      {
        reference: "20260110101500018-7018",
        from: Date.parse("2026-02-12T10:00:00Z"),
        author: null,
      },
    ]),
  },
};

/**
 * An unresolved stored reference stays selected as text, with the error,
 * until the user picks an object.
 */
export const EditUnresolvedStored: Story = {
  args: caseArgs(objectCases.unresolved),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText(args.label));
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
  args: { ...caseArgs(objectCases.wrongType), mode: "view" },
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
  args: { ...caseArgs(objectCases.invalid), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/is not an object reference/)).toBeVisible();
  },
};

/** In edit mode it stays selected as text, with the error, until replaced. */
export const EditInvalidStored: Story = {
  args: caseArgs(objectCases.invalid),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByLabelText(labelText(args.label));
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
  args: { ...caseArgs(objectCases.nativeValue), mode: "view" },
};

/** Without `objectTypeCode` every object is offered. */
export const AnyObjectType: Story = {
  args: caseArgs(objectCases.anyType),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByLabelText(labelText(args.label)));
    await expect(
      await screen.findByRole("option", { name: /SPECTROMETER_01/ }),
    ).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: caseArgs(objectCases.locked),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.getByRole("link", { name: "PRECURSOR_018" }),
    ).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: caseArgs(objectCases.lockedEmpty),
};

export const LongLabel: Story = {
  args: caseArgs(objectCases.longLabel),
};

/** Long code, name and identifier wrap instead of overflowing. */
export const LongValue: Story = {
  args: { ...caseArgs(objectCases.longValue), mode: "view" },
};

/** The smallest width an OBJECT field must support. */
export const NarrowContainer: Story = {
  args: caseArgs(objectCases.longValue),
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

export const NarrowContainerView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, mode: "view" },
};
