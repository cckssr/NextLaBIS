import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { vocabularyCases } from "../../../lib/mocks/fieldCases/vocabularyCases";
import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "../../../lib/mocks/fieldCases/fieldCase";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import {
  clipboardWriteText,
  stubClipboard,
} from "../../../lib/mocks/clipboardStub";
import {
  vocabularyCodec,
  vocabularyTermValidator,
} from "../../../lib/properties/vocabularyCodecs";
import {
  VocabularyPropertyField,
  type VocabularyPropertyFieldProps,
} from "./VocabularyPropertyField.client";

/** The case's field props, with the terms of its vocabulary. */
function caseArgs(fieldCase: PropertyFieldCase) {
  return {
    ...fieldCaseArgs(fieldCase, vocabularyCodec),
    terms: fieldCase.assignment.propertyType.vocabularyTerms ?? [],
  };
}

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: VocabularyPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [invalidValue, setInvalidValue] = useState(args.invalidValue);
  const [error, setError] = useState(args.error);
  return (
    <VocabularyPropertyField
      {...args}
      value={value}
      invalidValue={invalidValue}
      error={error}
      onChange={(next) => {
        setValue(next);
        setInvalidValue(undefined);
        // Picking a term resolves the error of a stored invalid code.
        if (invalidValue !== undefined) setError(undefined);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/VocabularyPropertyField",
  component: VocabularyPropertyField,
  args: {
    ...caseArgs(vocabularyCases.typical),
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
      <Box maw={320}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof VocabularyPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CdSe")).toBeVisible();
  },
};

export const ViewEmpty: Story = {
  args: { ...caseArgs(vocabularyCases.empty), mode: "view" },
};

/** Creating an object: nothing selected yet. */
export const EditEmpty: Story = {
  args: caseArgs(vocabularyCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox", { name: args.label });
    await expect(input).toHaveAttribute("placeholder", "Select a term");
    await userEvent.click(input);
    await userEvent.click(
      await screen.findByRole("option", { name: "Hexane" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith("HEXANE");
    await expect(input).toHaveValue("Hexane");
  },
};

export const EditFilled: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toHaveValue("CdSe");
  },
};

/**
 * Mandatory fields can be cleared like optional ones: a missing mandatory
 * value is a form-level error, as for every field.
 */
export const Mandatory: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("combobox")).toHaveAttribute(
      "aria-required",
      "true",
    );
    await userEvent.clear(canvas.getByRole("combobox"));
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

export const WithHint: Story = {
  args: {
    ...caseArgs(vocabularyCases.empty),
    hint: "Solvent the dots are stored in",
  },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...caseArgs(vocabularyCases.mandatoryEmpty), error: "Required" },
};

/** Search matches the label and the code; Enter picks the first match. */
export const Search: Story = {
  args: caseArgs(vocabularyCases.manyTerms),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, "ium");
    await waitFor(() =>
      expect(screen.queryByRole("option", { name: "Zinc" })).toBeNull(),
    );
    await expect(screen.getByRole("option", { name: "Cadmium" })).toBeVisible();

    await userEvent.clear(input);
    await userEvent.type(input, "pb"); // by code
    await userEvent.click(await screen.findByRole("option", { name: "Lead" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("PB");
  },
};

/** The text matches nothing: a message instead of an empty list. */
export const NoMatch: Story = {
  args: caseArgs(vocabularyCases.empty),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "zzz");
    await expect(await screen.findByText("No matching term")).toBeVisible();
  },
};

/** The clear button unsets the property. */
export const Clearing: Story = {
  args: caseArgs(vocabularyCases.optional),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { hidden: true }));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(canvas.getByRole("combobox")).toHaveValue("");
  },
};

/** Keyboard users clear by emptying the input and leaving the field. */
export const ClearingByKeyboard: Story = {
  args: caseArgs(vocabularyCases.optional),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(input).toHaveValue("");
  },
};

/** Enter picks the only remaining match without arrow keys. */
export const EnterConfirmsSingleMatch: Story = {
  args: caseArgs(vocabularyCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await userEvent.type(input, "chloro{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("CHLOROFORM");
    await expect(input).toHaveValue("Chloroform");
    await expect(screen.queryByRole("option")).toBeNull();
  },
};

/** Arrow-key highlight keeps the description readable (light fill from the theme). */
export const KeyboardHighlight: Story = {
  args: caseArgs(vocabularyCases.describedTermsEmpty),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.keyboard("{ArrowDown}");
    const option = (await screen.findAllByRole("option")).find(
      (item) => item.getAttribute("data-combobox-selected") === "true",
    );
    await expect(option).toBeDefined();
    const style = getComputedStyle(option as HTMLElement);
    await expect(style.backgroundColor).toBe("rgb(233, 236, 239)");
    await expect(style.color).not.toBe("rgb(255, 255, 255)");
  },
};

/** Terms show their description under the label in the list. */
export const WithDescriptions: Story = {
  args: caseArgs(vocabularyCases.describedTerms),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(
      await screen.findByText("Absorption spectrum, first exciton peak."),
    ).toBeVisible();
  },
};

/** Unofficial terms (added by users, awaiting approval) are marked. */
export const UnofficialTerm: Story = {
  args: caseArgs(vocabularyCases.unofficialTerm),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(await screen.findByText("Unofficial")).toBeVisible();
  },
};

export const UnofficialTermInView: Story = {
  args: { ...caseArgs(vocabularyCases.unofficialTerm), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CsPbBr₃")).toBeVisible();
    await expect(canvas.getByText("Unofficial")).toBeVisible();
  },
};

/**
 * A stored code that is no term (any more) is kept, shown with an error, and
 * replaced once the user picks a term.
 */
export const ErrorInView: Story = {
  args: { ...caseArgs(vocabularyCases.unknownTerm), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("GAAS")).toBeVisible();
    await expect(
      canvas.getByText(/is not a term of this vocabulary/),
    ).toBeVisible();
  },
};

export const EditInvalidStored: Story = {
  args: caseArgs(vocabularyCases.unknownTerm),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await expect(input).toHaveValue("GAAS");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole("option", { name: "InP" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("INP");
    await expect(input).toHaveValue("InP");
  },
};

/** The validator is a pure function; the field itself offers only terms. */
export const ValidatorCheck: Story = {
  args: { mode: "view" },
  play: async () => {
    const validate = vocabularyTermValidator(
      caseArgs(vocabularyCases.typical).terms,
    );
    await expect(validate("CDSE")).toBeNull();
    await expect(validate("cdse")).toBeNull();
    await expect(validate(null)).toBeNull();
    await expect(validate("GAAS")).toMatch(/GAAS/);
  },
};

export const ReadOnly: Story = {
  args: caseArgs(vocabularyCases.locked),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("Cadmium")).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: caseArgs(vocabularyCases.lockedEmpty),
};

export const LongLabel: Story = {
  args: caseArgs(vocabularyCases.longLabel),
};

/** A long term label wraps in view mode and in the list. */
export const LongTermLabel: Story = {
  args: { ...caseArgs(vocabularyCases.longTermLabel), mode: "view" },
};

export const LongTermLabelEdit: Story = {
  args: caseArgs(vocabularyCases.longTermLabel),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(await screen.findByRole("listbox")).toBeVisible();
  },
};

/** A vocabulary without terms: the dropdown says so instead of opening empty. */
export const NoTerms: Story = {
  args: { ...caseArgs(vocabularyCases.empty), terms: [] },
};

/** The smallest width a CONTROLLEDVOCABULARY field ("medium") must support. */
export const NarrowContainer: Story = {
  args: { ...caseArgs(vocabularyCases.partlyFilled), error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.medium}>
        <Story />
      </Box>
    ),
  ],
};

/** A number instead of a string: term codes are always text. */
export const InvalidNativeRawValue: Story = {
  args: { ...caseArgs(vocabularyCases.nativeValue), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("42")).toBeVisible();
    await expect(
      canvas.getByText(/is not a vocabulary term code/),
    ).toBeVisible();
  },
};

/** Codes arrive in any case or with whitespace; the field shows the term. */
export const StoredCodeNormalized: Story = {
  args: { ...caseArgs(vocabularyCases.unnormalizedCode), mode: "view" },
};

/** Copy in view mode copies the stored term code, not the label (decision 31). */
export const CopyStoredValue: Story = {
  args: { mode: "view" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Copy ${args.label}` }),
    );
    await expect(clipboardWriteText).toHaveBeenCalledWith(args.value);
  },
};
