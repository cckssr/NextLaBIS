import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen } from "storybook/test";

import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "@/lib/mocks/fieldCases/fieldCase";
import { listCases } from "@/lib/mocks/fieldCases/listCases";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import {
  PROPERTY_FIELD_MIN_WIDTH,
  type PropertyCodec,
} from "@/lib/properties/model";
import {
  VocabularyListField,
  type VocabularyListFieldProps,
} from "./VocabularyListField.client";

function caseArgs(fieldCase: PropertyFieldCase) {
  const { propertyType } = fieldCase.assignment;
  const codec = getPropertyCodec(propertyType) as PropertyCodec<
    readonly string[]
  >;
  return {
    ...fieldCaseArgs(fieldCase, codec),
    terms: propertyType.vocabularyTerms ?? [],
  };
}

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: VocabularyListFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <VocabularyListField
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
  title: "Properties/Fields/VocabularyListField",
  component: VocabularyListField,
  args: {
    ...caseArgs(listCases.terms),
    mode: "edit",
    onChange: fn(),
  },
  render: (args) => (
    <ControlledField key={`${args.code}-${String(args.value)}`} {...args} />
  ),
  decorators: [
    (Story) => (
      <Box maw={420}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof VocabularyListField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each term is a pill, an unofficial one with a badge. */
export const Default: Story = {
  play: async ({ canvas }) => {
    // A pill is as wide as its text.
    const pill = canvas.getByText("Si CCD").parentElement!;
    await expect(pill.offsetWidth).toBeLessThan(110);
    await expect(canvas.getByText("Unofficial")).toBeVisible();
  },
};

/** Unset. */
export const Empty: Story = {
  args: caseArgs(listCases.termsEmpty),
  play: async ({ canvas }) => {
    await expect(canvas.getByPlaceholderText("Select terms")).toBeVisible();
  },
};

/** The marker of a mandatory property. */
export const Mandatory: Story = {
  args: { ...caseArgs(listCases.termsEmpty), mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

/** The list stays open, so several terms take one click each. */
export const PickSeveral: Story = {
  args: caseArgs(listCases.termsEmpty),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    const options = await screen.findAllByRole("option");
    await userEvent.click(options[0]);
    await userEvent.click(options[1]);
    await expect(options[2]).toBeVisible();
    const [first, second] = args.terms;
    await expect(args.onChange).toHaveBeenLastCalledWith([
      first.code,
      second.code,
    ]);
    // Only the chosen terms have a check mark.
    const marks = () =>
      options.slice(0, 3).map((option) => !!option.querySelector("svg"));
    await expect(marks()).toEqual([true, true, false]);
    // Picking a term again removes it.
    await userEvent.click(options[0]);
    await expect(marks()).toEqual([false, true, false]);
    await expect(args.onChange).toHaveBeenLastCalledWith([second.code]);
  },
};

/** Enter picks the only match and leaves the search ready for the next term. */
export const EnterPicksTheOnlyMatch: Story = {
  args: caseArgs(listCases.termsEmpty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    const [first, second] = args.terms;
    await userEvent.type(input, `${first.code}{Enter}`);
    await expect(input).toHaveValue("");
    await expect(input).toHaveFocus();
    await userEvent.type(input, `${second.code}{Enter}`);
    await expect(args.onChange).toHaveBeenLastCalledWith([
      first.code,
      second.code,
    ]);
    // The same term once more removes nothing.
    await userEvent.type(input, `${second.code}{Enter}`);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect((await screen.findAllByRole("option")).length).toBeGreaterThan(
      1,
    );
  },
};

/** The Tab key leads to the next field, also while the list is open. */
export const TabLeavesTheField: Story = {
  render: (args) => (
    <>
      <ControlledField {...args} />
      <button type="button">Next field</button>
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await screen.findAllByRole("option");
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: "Next field" }),
    ).toHaveFocus();
    await expect(screen.queryByRole("option")).toBeNull();
  },
};

/** Backspace in the empty input removes the last term; the last one unsets. */
export const RemoveAll: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await userEvent.click(input);
    await userEvent.keyboard("{Backspace}".repeat(args.value?.length ?? 0));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** No term matches the search. */
export const NothingFound: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "xyz");
    await expect(await screen.findByText("No matching term")).toBeVisible();
  },
};

/** A code that is no term any more stays until the user removes it. */
export const UnknownTerm: Story = {
  args: caseArgs(listCases.unknownTerm),
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByText(
        '"PHOTOPLATE" is not a term of this vocabulary any more',
      ),
    ).toBeVisible();
    await userEvent.click(canvas.getByTitle("Remove PHOTOPLATE"));
    await expect(args.onChange).toHaveBeenLastCalledWith(["CCD_SI"]);
    await expect(canvas.queryByText(/is not a term/)).toBeNull();
  },
};

/** An error of the form or the server. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...caseArgs(listCases.termsEmpty), error: "Required" },
};

/** Long labels wrap in the narrowest column. */
export const NarrowContainer: Story = {
  args: {
    value: ["A", "B", "C"],
    terms: [
      {
        code: "A",
        label: "Photomultiplier tube with extended red sensitivity, cooled",
      },
      { code: "B", label: "CCD", official: false },
      { code: "C", label: "InGaAs array" },
    ],
  },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH} data-testid="narrow">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("narrow");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};
