import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "@/lib/mocks/fieldCases/fieldCase";
import { booleanCases } from "@/lib/mocks/fieldCases/booleanCases";
import { dateCases } from "@/lib/mocks/fieldCases/dateCases";
import { hyperlinkCases } from "@/lib/mocks/fieldCases/hyperlinkCases";
import { integerCases } from "@/lib/mocks/fieldCases/integerCases";
import { realCases } from "@/lib/mocks/fieldCases/realCases";
import { timestampCases } from "@/lib/mocks/fieldCases/timestampCases";
import { listCases } from "@/lib/mocks/fieldCases/listCases";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import {
  PROPERTY_FIELD_MIN_WIDTH,
  type PropertyCodec,
  type RawPropertyValue,
} from "@/lib/properties/model";
import { MAX_REPEATED_ENTRIES } from "@/lib/properties/form/propertyAccess";
import { renderValueField } from "../form/PropertyField.client";
import {
  RepeatedPropertyField,
  type RepeatedPropertyFieldProps,
} from "./RepeatedPropertyField.client";

/**
 * The case as if its property had several values, because the
 * mocks have one with several values only for some types.
 */
const severalOf = (
  { objectType, assignment }: PropertyFieldCase,
  raw: RawPropertyValue,
): PropertyFieldCase => ({
  objectType,
  assignment: {
    ...assignment,
    propertyType: { ...assignment.propertyType, multiValue: true },
  },
  raw,
});

const severalCases = {
  integers: severalOf(integerCases.typical, ["12", "850"]),
  /** The second of three numbers does not parse. */
  invalidInteger: severalOf(integerCases.typical, ["12", "8x", "90"]),
  reals: severalOf(realCases.typical, ["1.5", "2.25"]),
  dates: severalOf(dateCases.typical, ["2026-02-12", "2026-02-13"]),
  dateTimes: severalOf(timestampCases.typical, [
    "2026-02-13 08:15:00 +0000",
    "2026-02-13 13:40:00 +0000",
  ]),
  links: severalOf(hyperlinkCases.typical, [
    "https://example.org/protocol",
    "https://example.org/a/very/long/path/to/the/second/protocol.html",
  ]),
  booleans: severalOf(booleanCases.yes, ["true", "false"]),
  timestampArrays: severalOf(listCases.timestamps, [
    ["2026-02-13 08:15:00 +0000", "2026-02-13 13:40:00 +0000"],
    ["2026-02-14 08:15:00 +0000"],
  ]),
};

function caseArgs(fieldCase: PropertyFieldCase) {
  const { propertyType } = fieldCase.assignment;
  const codec = getPropertyCodec(propertyType) as PropertyCodec<
    readonly unknown[]
  >;
  return { ...fieldCaseArgs(fieldCase, codec), propertyType };
}

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: RepeatedPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [error, setError] = useState(args.error);
  return (
    <>
      <RepeatedPropertyField
        {...args}
        value={value}
        error={error}
        onChange={(next) => {
          setValue(next);
          setError(undefined);
          args.onChange?.(next);
        }}
      />
      <button type="button">Next field</button>
    </>
  );
}

const meta = {
  title: "Properties/Fields/RepeatedPropertyField",
  component: RepeatedPropertyField,
  args: {
    ...caseArgs(listCases.keywords),
    renderEntry: renderValueField,
    mode: "edit",
    onChange: fn(),
    onValidationChange: fn(),
    onInvalidInput: fn(),
  },
  argTypes: { renderEntry: { control: false } },
  render: (args) => <ControlledField key={args.code} {...args} />,
  decorators: [
    (Story) => (
      <Box maw={420}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof RepeatedPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An input for each text. */
export const Texts: Story = {
  play: async ({ canvas, args }) => {
    await expect(
      canvas
        .getAllByRole<HTMLInputElement>("textbox")
        .map((input) => input.value),
    ).toEqual(args.value);
    await expect(
      canvas.getByRole("group", { name: args.label }),
    ).toBeInTheDocument();
  },
};

/** Unset: one empty input, ready to type in. */
export const Empty: Story = {
  args: caseArgs(listCases.keywordsEmpty),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("textbox")).toHaveLength(1);
    await expect(
      canvas.queryByRole("button", { name: "Remove entry 1" }),
    ).toBeNull();
  },
};

/** The marker of a mandatory property. */
export const Mandatory: Story = {
  args: { ...caseArgs(listCases.keywordsEmpty), mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

/** Several texts in one go: Enter starts the next one. */
export const EnterAddsAnEntry: Story = {
  args: caseArgs(listCases.keywordsEmpty),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.keyboard("core{Enter}shell{Enter}");
    const inputs = canvas.getAllByRole("textbox");
    await expect(inputs).toHaveLength(3);
    await expect(inputs[2]).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith(["core", "shell"]);
    // Enter in the empty entry adds no further one.
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getAllByRole("textbox")).toHaveLength(3);
    // Leaving the field removes the empty entry.
    await userEvent.click(canvas.getByRole("button", { name: "Next field" }));
    await waitFor(() => expect(canvas.getAllByRole("textbox")).toHaveLength(2));
  },
};

/** The button does the same as Enter. */
export const AddWithTheMouse: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await userEvent.keyboard("new");
    await expect(args.onChange).toHaveBeenLastCalledWith([
      ...(args.value ?? []),
      "new",
    ]);
  },
};

/** The Tab key leads through the entries and the button to the next field. */
export const TabLeavesTheField: Story = {
  play: async ({ canvas, userEvent, args }) => {
    canvas.getAllByRole("textbox")[0].focus();
    for (const input of canvas.getAllByRole("textbox").slice(1)) {
      await userEvent.tab();
      await expect(input).toHaveFocus();
    }
    await userEvent.tab();
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: "Next field" }),
    ).toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** The button removes an entry; the last one leaves an empty input. */
export const Remove: Story = {
  args: { value: ["core", "shell"] },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove entry 1" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(["shell"]);
    await expect(canvas.getByRole("textbox")).toHaveValue("shell");
    await expect(canvas.getByRole("textbox")).toHaveFocus();
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove entry 1" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(canvas.getByRole("textbox")).toHaveValue("");
  },
};

/** With the keyboard, an emptied entry goes away. */
export const RemoveByEmptying: Story = {
  args: { value: ["core", "shell"] },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getAllByRole("textbox")[0]);
    await expect(args.onChange).toHaveBeenLastCalledWith(["shell"]);
    await userEvent.click(canvas.getByRole("button", { name: "Next field" }));
    await waitFor(() =>
      expect(canvas.getByRole("textbox")).toHaveValue("shell"),
    );
  },
};

/** A wrong entry has its error below it and blocks saving. */
export const InvalidEntry: Story = {
  args: caseArgs(severalCases.integers),
  play: async ({ canvas, userEvent, args }) => {
    const [first, second] = canvas.getAllByRole("textbox");
    await userEvent.type(second, "x");
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      expect.stringMatching(/^Entry 2: /),
    );
    await expect(args.onInvalidInput).toHaveBeenLastCalledWith("12\n850x");
    await userEvent.click(first);
    await waitFor(() => expect(second).toHaveAttribute("aria-invalid", "true"));
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.type(second, "{Backspace}1");
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(null);
    await expect(args.onChange).toHaveBeenLastCalledWith([12n, 8501n]);
  },
};

/** A stored entry that does not parse is corrected in its place. */
export const EditInvalidStored: Story = {
  args: caseArgs(severalCases.invalidInteger),
  play: async ({ canvas, userEvent, args }) => {
    const wrong = canvas.getAllByRole("textbox")[1];
    await expect(wrong).toHaveValue("8x");
    await expect(wrong).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(wrong, "{Backspace}5");
    await expect(args.onChange).toHaveBeenLastCalledWith([12n, 85n, 90n]);
    await expect(wrong).not.toHaveAttribute("aria-invalid", "true");
  },
};

/** An error of the form or the server concerns the whole property. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...caseArgs(listCases.keywordsEmpty), error: "Required" },
};

export const Integers: Story = { args: caseArgs(severalCases.integers) };

export const Reals: Story = { args: caseArgs(severalCases.reals) };

/** Enter in the calendar picks a day and adds no entry. */
export const Dates: Story = {
  args: caseArgs(severalCases.dates),
  play: async ({ canvas, userEvent, args }) => {
    const [first] = canvas.getAllByRole("textbox");
    await userEvent.clear(first);
    await userEvent.type(first, "12.03.2026");
    await expect(args.onChange).toHaveBeenLastCalledWith([
      "2026-03-12",
      "2026-02-13",
    ]);
  },
};

export const Timestamps: Story = { args: caseArgs(severalCases.dateTimes) };

export const Links: Story = { args: caseArgs(severalCases.links) };

/** Yes and No; Delete empties an entry. */
export const Booleans: Story = {
  args: caseArgs(severalCases.booleans),
  play: async ({ canvas, userEvent, args }) => {
    canvas.getAllByRole("checkbox")[1].focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith([true, false, true]);
    await userEvent.keyboard("{Delete}");
    await expect(args.onChange).toHaveBeenLastCalledWith([true, false]);
  },
};

/** Several arrays: a semicolon separates numbers, an entry is an array. */
export const NumberArrays: Story = {
  args: caseArgs(listCases.arrays),
  play: async ({ canvas, userEvent, args }) => {
    const before = canvas.getAllByRole("textbox").length;
    await userEvent.click(canvas.getByRole("button", { name: "Add list" }));
    await userEvent.keyboard("3; 1{Enter}1");
    await expect(canvas.getAllByRole("textbox")).toHaveLength(before + 1);
    await expect(args.onChange).toHaveBeenLastCalledWith([
      ...(args.value ?? []),
      [3n, 1n, 1n],
    ]);
  },
};

/** Several arrays with a line per point in time. */
export const TimestampArrays: Story = {
  args: caseArgs(severalCases.timestampArrays),
};

/** As many values as get an input each; typing stays fast. */
export const ManyEntries: Story = {
  args: {
    value: Array.from({ length: MAX_REPEATED_ENTRIES }, (_, i) => `Text ${i}`),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getAllByRole("textbox")[1], "!");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining(["Text 0", "Text 1!"]),
    );
  },
};

/** Nothing sticks out of the narrowest column. */
export const NarrowContainer: Story = {
  args: caseArgs(severalCases.links),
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
