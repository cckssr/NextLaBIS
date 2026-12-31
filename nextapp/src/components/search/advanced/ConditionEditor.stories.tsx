import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen } from "storybook/test";

import { NEW_CONDITION } from "@/lib/search/advanced/editQuery";
import { groupFields, withProperties } from "@/lib/search/advanced/fieldList";
import {
  getKindPropertiesMock,
  getSearchPageDataMock,
} from "@/lib/search/mockProvider";
import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { ConditionEditor } from "./ConditionEditor.client";

const { advanced } = getSearchPageDataMock({ ...EMPTY_SEARCH, where: "" });
const properties = getKindPropertiesMock("OBJECT");
const fields = groupFields(
  withProperties(advanced?.fields.OBJECT ?? [], properties),
  properties,
  ["QUANTUM_DOT_SAMPLE"],
);
const SIZE = "p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM";

const meta = {
  title: "Search/Advanced/ConditionEditor",
  component: ConditionEditor,
  parameters: { layout: "padded" },
  args: {
    condition: {
      ...NEW_CONDITION,
      field: SIZE,
      operator: "between",
      values: ["2.5", "6"],
    },
    fields,
    onChange: fn(),
    onLoadChoices: fn(),
  },
  render: function Render(args) {
    const [condition, setCondition] = useState(args.condition);
    return (
      <ConditionEditor
        {...args}
        condition={condition}
        onChange={(next) => {
          setCondition(next);
          args.onChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof ConditionEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Another comparison keeps what was entered, if it fits. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Comparison" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "is at least" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ operator: ">=", values: ["2.5"] }),
    );
  },
};

/** Typing replaces the field, without deleting its name first. */
export const ChangeField: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole<HTMLInputElement>("combobox", {
      name: "Field",
    });
    await userEvent.click(field);
    await expect(field.selectionStart).toBe(0);
    await expect(field.selectionEnd).toBe(field.value.length);
    await userEvent.keyboard("core mat{Enter}");
    await expect(field).toHaveValue("Core material");
  },
};

/** Comparisons whose name leaves something open have a hint. */
export const Comparisons: Story = {
  args: { condition: { ...NEW_CONDITION, field: "name", values: ["dots"] } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Comparison" }));
    await expect(
      await screen.findByText("* for any text, ? for one character"),
    ).toBeInTheDocument();
  },
};

/** Without a field yet; those of the chosen type are listed first. */
export const New: Story = {
  args: { condition: NEW_CONDITION, isFocused: true },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("combobox", { name: "Field" });
    await expect(field).toHaveFocus();
    await userEvent.click(field);
    await expect(
      await screen.findByText("Properties of QUANTUM_DOT_SAMPLE"),
    ).toBeInTheDocument();
    await userEvent.type(field, "core mat");
    await userEvent.click(
      await screen.findByRole("option", { name: /Core material/i }),
    );
    await expect(
      canvas.getByRole("combobox", { name: "Comparison" }),
    ).toHaveValue("is one of");
  },
};

/** Kept, but not searched. */
export const Off: Story = {
  args: { condition: { ...meta.args.condition, isOff: true } },
};

/** Needs no value. */
export const Empty: Story = {
  args: {
    condition: { ...NEW_CONDITION, field: SIZE, operator: "empty", values: [] },
  },
};

export const WithMistake: Story = {
  args: {
    condition: {
      ...NEW_CONDITION,
      field: SIZE,
      operator: ">",
      values: ["large"],
    },
    mistake: "Enter a number",
  },
};

/** The field gets a line of its own. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
