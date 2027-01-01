import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "@/lib/mocks/fieldCases/fieldCase";
import { listCases } from "@/lib/mocks/fieldCases/listCases";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import { DisplayLocaleProvider } from "@/lib/properties/format/displayLocaleContext";
import {
  PROPERTY_FIELD_MIN_WIDTH,
  type PropertyCodec,
} from "@/lib/properties/model";
import {
  ArrayPropertyField,
  isArrayType,
  type ArrayPropertyFieldProps,
  type ArrayValue,
} from "./ArrayPropertyField.client";

function caseArgs(fieldCase: PropertyFieldCase) {
  const { propertyType } = fieldCase.assignment;
  const { dataType } = propertyType;
  if (!isArrayType(dataType)) throw new Error(`${propertyType.code}: no array`);
  const codec = getPropertyCodec(propertyType) as PropertyCodec<ArrayValue>;
  return { ...fieldCaseArgs(fieldCase, codec), dataType };
}

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: ArrayPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [invalid, setInvalid] = useState({
    invalidValue: args.invalidValue,
    error: args.error,
  });
  return (
    <ArrayPropertyField
      {...args}
      {...invalid}
      value={value}
      onChange={(next) => {
        setValue(next);
        setInvalid({ invalidValue: undefined, error: undefined });
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/Fields/ArrayPropertyField",
  component: ArrayPropertyField,
  args: {
    ...caseArgs(listCases.numbers),
    mode: "edit",
    onChange: fn(),
    onValidationChange: fn(),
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
} satisfies Meta<typeof ArrayPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Numbers in a line, and how many there are. */
export const Numbers: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveValue(
      "7; 3; 1; 0.1; 0; -0.1; -1; -3; -7",
    );
    await expect(canvas.getByText("9 entries")).toBeVisible();
  },
};

/** Unset: an example as placeholder. */
export const Empty: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas }) => {
    await expect(canvas.getByPlaceholderText("e.g. 1.5; 2.5; 5")).toBeVisible();
  },
};

/** The marker of a mandatory property. */
export const Mandatory: Story = {
  args: { ...caseArgs(listCases.empty), mandatory: true },
};

/** Leaving the field rewrites the list with semicolons. */
export const Typing: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "1,5;2.50{Enter}3e2;");
    await expect(args.onChange).toHaveBeenLastCalledWith([1.5, 2.5, 300]);
    await userEvent.tab();
    await expect(input).toHaveValue("1.5; 2.5; 300");
    await expect(canvas.getByText("3 entries")).toBeVisible();
  },
};

/**
 * A space always separates. Digits grouped with a narrow space, as copied from
 * view mode, stay together.
 */
export const SpacesSeparate: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "1,5 2.5 12\u202F345 12 345");
    await userEvent.tab();
    await expect(input).toHaveValue("1.5; 2.5; 12345; 12; 345");
    await expect(canvas.getByText("5 entries")).toBeVisible();
    await expect(args.onChange).toHaveBeenLastCalledWith([
      1.5, 2.5, 12345, 12, 345,
    ]);
  },
};

/** Cells copied from a spreadsheet have line breaks or tabs between them. */
export const PastedCells: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("textbox"));
    await userEvent.paste("412.5\n587.1\t631\n");
    await expect(args.onChange).toHaveBeenLastCalledWith([412.5, 587.1, 631]);
  },
};

/** The brackets of the ELN are read, but never written. */
export const PastedFromEln: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.paste("[1.5, 2.5]");
    await userEvent.tab();
    await expect(input).toHaveValue("1.5; 2.5");
  },
};

/** The Tab key leads to the next field and types nothing. */
export const TabLeavesTheField: Story = {
  render: (args) => (
    <>
      <ControlledField {...args} />
      <button type="button">Next field</button>
    </>
  ),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("textbox"), "; x");
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: "Next field" }),
    ).toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Wrong entries are underlined; a click on the error selects the first. */
export const InvalidEntry: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>("textbox");
    await userEvent.type(input, "412.5; 58x.1; 631; n/a");
    await expect(canvasElement.querySelector("mark")).toBeNull();
    await userEvent.tab();
    const error = await canvas.findByRole("button", {
      name: /^Entry 2 \(58x\.1\): /,
    });
    const marks = [...canvasElement.querySelectorAll("mark")];
    await expect(marks.map((mark) => mark.textContent)).toEqual([
      "58x.1",
      "n/a",
    ]);
    await userEvent.click(error);
    await expect(input).toHaveFocus();
    await expect(
      input.value.slice(input.selectionStart, input.selectionEnd),
    ).toBe("58x.1");
    await userEvent.keyboard("581");
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      expect.stringMatching(/^Entry 4/),
    );
  },
};

/** Commas do not separate, because one can be a decimal separator. */
export const CommasDoNotSeparate: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "1,2,3");
    await userEvent.tab();
    await expect(
      await canvas.findByText(/Separate the entries with semicolons/),
    ).toBeVisible();
  },
};

/** A stored entry that is no number can be corrected in place. */
export const EditInvalidStored: Story = {
  args: caseArgs(listCases.invalidNumber),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("textbox")).toHaveValue("576.4; NaN; 594.8");
    await expect(canvasElement.querySelector("mark")).toHaveTextContent("NaN");
  },
};

/** An error of the server marks no entry. */
export const ErrorState: Story = {
  name: "Error",
  args: { error: "The value does not match the pattern of the property." },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("mark")).toBeNull();
  },
};

/** Emptying the field unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** The decimal separator follows the display locale. */
export const GermanLocale: Story = {
  decorators: [
    (Story) => (
      <DisplayLocaleProvider locale="de-DE">
        <Story />
      </DisplayLocaleProvider>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveValue(
      "7; 3; 1; 0,1; 0; -0,1; -1; -3; -7",
    );
  },
};

/** No digit of a whole number above 2^53 is lost. */
export const LargeNumbers: Story = {
  args: caseArgs(listCases.largeNumbers),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("textbox"), "; 7");
    await expect(args.onChange).toHaveBeenLastCalledWith([
      9007199254740993n,
      5n,
      7n,
    ]);
  },
};

/** Texts have a line each and can contain commas and semicolons. */
export const Texts: Story = {
  args: caseArgs(listCases.operators),
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByText("One entry per line · 2 entries"),
    ).toBeVisible();
    await userEvent.type(canvas.getByRole("textbox"), "{Enter}Li, Wei ");
    await expect(args.onChange).toHaveBeenLastCalledWith([
      "Wilson, Alice",
      "Davis; Charles",
      "Li, Wei",
    ]);
  },
};

/** Unset texts. */
export const TextsEmpty: Story = { args: caseArgs(listCases.operatorsEmpty) };

/** Timestamps are read and shown as in the field of a single one. */
export const Timestamps: Story = {
  args: caseArgs(listCases.timestamps),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await userEvent.type(
      canvas.getByRole("textbox"),
      "30.09.2026 14:30Z{Enter}2026-10-01 08:00Z",
    );
    await expect(args.onChange).toHaveBeenLastCalledWith([
      "2026-09-30T14:30:00+00:00",
      "2026-10-01T08:00:00+00:00",
    ]);
  },
};

/** The longest list that can be edited; longer ones are locked. */
export const LongestEditable: Story = {
  args: caseArgs(listCases.longestEditable),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>("textbox");
    await expect(input.clientHeight).toBeLessThan(260);
    // An error at the end is out of sight until the user clicks on it.
    await userEvent.click(input);
    input.setSelectionRange(input.value.length, input.value.length);
    await userEvent.paste("; 58x");
    input.scrollTop = 0;
    await userEvent.tab();
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Entry 1001 / }),
    );
    await waitFor(() => {
      const box = input.getBoundingClientRect();
      const mark = canvasElement.querySelector("mark")?.getBoundingClientRect();
      if (!mark || mark.top < box.top || mark.bottom > box.bottom)
        throw new Error("The mark is out of sight");
      if (box.bottom - mark.bottom > 12)
        throw new Error("The mark is not in the last line");
    });
  },
};

/** In the narrowest column the underlines still lie under their entries. */
export const NarrowContainer: Story = {
  args: caseArgs(listCases.empty),
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>("textbox");
    await userEvent.click(input);
    await userEvent.paste(
      `${Array.from({ length: 40 }, (_, i) => `${i}.25`).join("; ")}; 58x`,
    );
    await userEvent.tab();
    const mark = await waitFor(() => {
      const found = canvasElement.querySelector("mark");
      if (!found) throw new Error("No mark yet");
      return found;
    });
    // Both texts wrap alike, so the last entry is in the last line of both.
    const bottomGap =
      input.getBoundingClientRect().bottom -
      mark.getBoundingClientRect().bottom;
    await expect(bottomGap).toBeGreaterThan(0);
    await expect(bottomGap).toBeLessThan(12);
  },
};
