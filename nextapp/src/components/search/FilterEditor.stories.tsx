import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { getSearchPageDataMock } from "@/lib/search/mockProvider";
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

export const Place: Story = { args: { field: fieldOf("Place") } };
