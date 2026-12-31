import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  getFilterChoicesMock,
  getSearchPageDataMock,
} from "@/lib/search/mockProvider";
import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { FilterEditor } from "./FilterEditor.client";

const { fields } = getSearchPageDataMock({
  ...EMPTY_SEARCH,
  kind: "OBJECT",
  filters: [{ id: "type", value: "QUANTUM_DOT_SAMPLE" }],
});

/** The filter with this label for a quantum dot sample. */
function fieldOf(label: string) {
  const field = fields.find((f) => f.label === label);
  if (!field) throw new Error(`No filter ${label}`);
  return field;
}

const meta = {
  title: "Search/FilterEditor",
  component: FilterEditor,
  parameters: { layout: "padded" },
  args: { field: fieldOf("Particle size (nm)"), value: "", onApply: fn() },
} satisfies Meta<typeof FilterEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One end is enough; a comma works as well as a point. */
export const Numbers: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const from = canvas.getByLabelText(/from$/);
    await userEvent.type(from, "2,x");
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(canvas.getByText("Enter a number")).toBeVisible();
    await expect(args.onApply).not.toHaveBeenCalled();
    await userEvent.clear(from);
    await userEvent.type(from, "2,5{Enter}");
    await expect(args.onApply).toHaveBeenLastCalledWith("2.5..");
  },
};

export const Days: Story = {
  args: { field: fieldOf("Synthesis date"), value: "2024-01-15..2024-02-01" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(args.onApply).toHaveBeenLastCalledWith(
      "2024-01-15..2024-02-01",
    );
  },
};

/** Both inputs and the button stay on one line, also with an error. */
export const LongLabel: Story = {
  args: {
    field: {
      ...fieldOf("Synthesis date"),
      label: "Date of the last calibration of the instrument",
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 426 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const from = canvas.getByRole("textbox", { name: /from$/ });
    const to = canvas.getByRole("textbox", { name: / to$/ });
    const apply = canvas.getByRole("button", { name: "Apply" });
    await userEvent.type(from, "2024-02-01");
    await userEvent.type(to, "2024-01-15");
    await userEvent.click(apply);
    await expect(canvas.getByText("Before from")).toBeVisible();
    const topOf = (element: Element) => element.getBoundingClientRect().top;
    await expect(topOf(to)).toBe(topOf(from));
    await expect(topOf(apply)).toBe(topOf(from));
  },
};

/** The same input as for a property: other spellings, and a calendar. */
export const PickDay: Story = {
  args: { field: fieldOf("Synthesis date") },
  play: async ({ args, canvas, userEvent }) => {
    const from = canvas.getByRole("textbox", { name: /from$/ });
    await userEvent.type(from, "12.02.2026");
    await userEvent.click(canvas.getByRole("button", { name: /to$/ }));
    await userEvent.click(
      await canvas.findByRole("button", { name: "20 March 2026" }),
    );
    await expect(canvas.getByRole("textbox", { name: /to$/ })).toHaveValue(
      "2026-03-20",
    );
    await userEvent.type(from, "x");
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(from).toBeInvalid();
    await userEvent.type(from, "{Backspace}{Enter}");
    await expect(args.onApply).toHaveBeenLastCalledWith(
      "2026-02-12..2026-03-20",
    );
  },
};

/** Nothing is between these ends, so it is not even searched. */
export const ReversedRange: Story = {
  args: { field: fieldOf("Synthesis date") },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: /from$/ }),
      "2024-02-01",
    );
    const to = canvas.getByRole("textbox", { name: /to$/ });
    await userEvent.type(to, "2024-01-15");
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(canvas.getByText("Before from")).toBeVisible();
    await expect(args.onApply).not.toHaveBeenCalled();
    await userEvent.clear(to);
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(args.onApply).toHaveBeenLastCalledWith("2024-02-01..");
  },
};

/** Typing and Enter take the first term that fits, a second Enter applies it. */
export const TermByKeyboard: Story = {
  args: { field: fieldOf("Core material") },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "InP");
    await canvas.findByRole("option", { name: "InP" });
    await userEvent.keyboard("{Enter}{Enter}");
    await expect(args.onApply).toHaveBeenLastCalledWith("INP");
  },
};

/** Several terms of a vocabulary; one of them has to match. */
export const Terms: Story = {
  args: { field: fieldOf("Core material"), value: "CDSE" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(await canvas.findByRole("option", { name: "InP" }));
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(args.onApply).toHaveBeenLastCalledWith("CDSE,INP");
  },
};

/** Everything without one of the terms, also without a value. */
export const Exclude: Story = {
  args: { field: fieldOf("Core material"), value: "CDSE,INP" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Exclude" }));
    await expect(canvas.getByText("None of them may match")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(args.onApply).toHaveBeenLastCalledWith("!CDSE,INP");
  },
};

/** Starts as it is set, and can be turned back. */
export const Excluded: Story = {
  args: { field: fieldOf("Particle size (nm)"), value: "!2..8" },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByLabelText(/from$/)).toHaveValue("2");
    await userEvent.click(canvas.getByRole("checkbox", { name: "Exclude" }));
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(args.onApply).toHaveBeenLastCalledWith("2..8");
  },
};

/** openBIS cannot exclude what a parent has, so there is no choice for it. */
export const OfParent: Story = {
  args: { field: fieldOf("Parent › Code or name"), value: "QD_" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("checkbox")).toBeNull();
  },
};

export const YesOrNo: Story = {
  args: { field: fieldOf("Validated"), value: "true" },
};

/** An empty text removes the filter. */
export const TextValue: Story = {
  args: { field: fieldOf("Preparation notes"), value: "washed" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await userEvent.click(canvas.getByRole("button", { name: "Apply" }));
    await expect(args.onApply).toHaveBeenLastCalledWith(null);
  },
};

export const LinkedObject: Story = { args: { field: fieldOf("Precursor") } };

/** Typing and Enter replace the place, a second Enter applies it. */
export const Space: Story = {
  args: {
    field: {
      ...fieldOf("Space"),
      choices: getFilterChoicesMock("space"),
      choiceSource: undefined,
    },
    value: "SPACE_ONE",
  },
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("combobox");
    await expect(field).toHaveValue("SPACE_ONE");
    await userEvent.clear(field);
    await userEvent.type(field, "nano_lab");
    await userEvent.keyboard("{Enter}{Enter}");
    await expect(args.onApply).toHaveBeenLastCalledWith("NANO_LAB");
  },
};

/** There can be thousands of collections, so they are loaded only now. */
export const LoadingChoices: Story = {
  args: { field: fieldOf("Collection"), onLoadChoices: fn() },
  play: async ({ args, canvas }) => {
    await expect(args.onLoadChoices).toHaveBeenCalledWith("collection");
    await expect(canvas.getByRole("combobox")).toBeDisabled();
  },
};

export const ChoicesFailed: Story = {
  args: { field: { ...fieldOf("Collection"), hasFailed: true } },
};
