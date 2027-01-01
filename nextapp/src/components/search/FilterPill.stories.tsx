import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { getSearchPageDataMock } from "@/lib/search/mockProvider";
import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { FilterPill } from "./FilterPill.client";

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
  title: "Search/FilterPill",
  component: FilterPill,
  parameters: { layout: "padded" },
  args: {
    field: fieldOf("Particle size (nm)"),
    value: "2.5..8",
    onChange: fn(),
    onRemove: fn(),
  },
} satisfies Meta<typeof FilterPill>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A click opens the inputs. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /^Particle size.*2.5 – 8$/ }),
    );
    const to = await screen.findByLabelText(/to$/);
    await userEvent.clear(to);
    await userEvent.type(to, "6{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2.5..6");
    await userEvent.click(
      canvas.getByRole("button", { name: /^Remove filter/ }),
    );
    await expect(args.onRemove).toHaveBeenCalledOnce();
  },
};

/** It starts with its inputs, and goes if they are closed without a value. */
export const New: Story = {
  args: { value: "" },
  play: async ({ args, userEvent }) => {
    await waitFor(() => expect(screen.getByLabelText(/from$/)).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await expect(args.onRemove).toHaveBeenCalledOnce();
  },
};

export const OpenRange: Story = { args: { value: "2.5.." } };

export const Days: Story = {
  args: { field: fieldOf("Creation date"), value: "2024-01-15..2024-02-01" },
};

export const ManyChoices: Story = {
  args: { field: fieldOf("Core material"), value: "CDSE,PBS,INP" },
};

export const Excluded: Story = {
  args: { field: fieldOf("Core material"), value: "!CDSE,INP" },
};

export const OfParent: Story = {
  args: { field: fieldOf("Parent › Code or name"), value: "PRECURSOR" },
};

/** Cut off, so that several filters fit on one row. */
export const LongText: Story = {
  args: {
    field: fieldOf("Preparation notes"),
    value: "washed three times with ethanol and dried under argon",
  },
};
