import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { toPropertyField, type FilterField } from "@/lib/search/searchFilters";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import { ConditionValue } from "./ConditionValue.client";

const fieldOf = (propertyType: PropertyTypeDefinition): FilterField =>
  toPropertyField({ propertyType })[0];
const NOTES = fieldOf({ code: "NOTES", label: "Notes", dataType: "VARCHAR" });
const SIZE = fieldOf({ code: "SIZE", label: "Size (nm)", dataType: "REAL" });
const CREATED: FilterField = {
  id: "created",
  label: "Creation date",
  form: "days",
};
const MATERIAL = fieldOf({
  code: "MATERIAL",
  label: "Core material",
  dataType: "CONTROLLEDVOCABULARY",
  vocabularyTerms: [
    { code: "CDSE", label: "Cadmium selenide", official: true },
    { code: "INP", label: "Indium phosphide", official: true },
  ],
});

const meta = {
  title: "Search/Advanced/ConditionValue",
  component: ConditionValue,
  args: {
    field: NOTES,
    condition: { operator: "contains", values: ["toluene"] },
    onChange: fn(),
  },
  render: function Render(args) {
    const [values, setValues] = useState(args.condition.values);
    return (
      <ConditionValue
        {...args}
        condition={{ ...args.condition, values }}
        onChange={(next) => {
          setValues(next);
          args.onChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof ConditionValue>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The question mark explains the signs. */
export const Pattern: Story = {
  args: { condition: { operator: "like", values: [""] } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "How to write a pattern" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Starts with QD")).toBeVisible(),
    );
  },
};

/** Several codes can be pasted at once, e.g. a column of a spreadsheet. */
export const PastedList: Story = {
  args: { condition: { operator: "is", values: [] } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.paste("QD_1\nQD_2\nQD_3");
    await expect(args.onChange).toHaveBeenLastCalledWith([
      "QD_1",
      "QD_2",
      "QD_3",
    ]);
  },
};

export const NumberRange: Story = {
  args: {
    field: SIZE,
    condition: { operator: "between", values: ["2,5", "6"] },
  },
};

export const Day: Story = {
  args: {
    field: CREATED,
    condition: { operator: "<", values: ["2026-02-12"] },
  },
};

export const LastDays: Story = {
  args: {
    field: CREATED,
    condition: { operator: "last", values: ["30", "day"] },
  },
};

export const ThisWeek: Story = {
  args: { field: CREATED, condition: { operator: "this", values: ["week"] } },
};

export const Terms: Story = {
  args: { field: MATERIAL, condition: { operator: "is", values: ["CDSE"] } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("combobox"), "indium");
    await userEvent.click(
      await screen.findByRole("option", { name: "Indium phosphide" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(["CDSE", "INP"]);
  },
};

export const YesOrNo: Story = {
  args: {
    field: fieldOf({ code: "OK", label: "Validated", dataType: "BOOLEAN" }),
    condition: { operator: "is", values: ["true"] },
  },
};

/** The choices of persons and places are loaded when they are needed. */
export const Loading: Story = {
  args: {
    field: {
      id: "by",
      label: "Created by",
      form: "choice",
      choices: [{ value: "@me", label: "Me" }],
      choiceSource: "persons",
    },
    condition: { operator: "is", values: ["@me"] },
    onLoadChoices: fn(),
  },
  play: async ({ args }) => {
    await expect(args.onLoadChoices).toHaveBeenCalledWith("persons");
  },
};

export const LoadingFailed: Story = {
  args: {
    ...Loading.args,
    field: { ...(Loading.args?.field ?? NOTES), hasFailed: true },
  },
};
