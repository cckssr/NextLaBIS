import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import {
  getFilterChoicesMock,
  getSearchPageDataMock,
} from "@/lib/search/mockProvider";
import { EMPTY_SEARCH, type SearchFilter } from "@/lib/search/searchQuery";
import { FilterBar } from "./FilterBar.client";

function argsOf(filters: SearchFilter[]) {
  const { fields } = getSearchPageDataMock({
    ...EMPTY_SEARCH,
    kind: "OBJECT",
    filters,
  });
  return { fields, filters };
}

const TYPE = { id: "type", value: "QUANTUM_DOT_SAMPLE" };
const MANY = [
  TYPE,
  { id: "space", value: "SPACE_ONE" },
  { id: "created", value: "2024-01-01.." },
  { id: "p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM", value: "2..8" },
  { id: "p.QUANTUM_DOT_SAMPLE.CORE_MATERIAL", value: "CDSE,INP" },
  { id: "p.QUANTUM_DOT_SAMPLE.IS_VALIDATED", value: "true" },
  { id: "p.QUANTUM_DOT_SAMPLE.PREPARATION_NOTES", value: "washed" },
];

const meta = {
  title: "Search/FilterBar",
  component: FilterBar,
  parameters: { layout: "padded" },
  args: {
    ...argsOf([TYPE]),
    onChange: fn(),
    onLoadChoices: async (source) => getFilterChoicesMock(source),
  },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** After a type was chosen, the menu has its properties. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await expect(
      screen.queryByRole("menuitem", { name: "Object type" }),
    ).toBeNull();
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Preparation notes" }),
    );
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Preparation notes" }),
      "washed{Enter}",
    );
    await expect(args.onChange).toHaveBeenLastCalledWith([
      TYPE,
      { id: "p.QUANTUM_DOT_SAMPLE.PREPARATION_NOTES", value: "washed" },
    ]);
  },
};

/** The choices come when they are needed; then the input has the focus. */
export const ChoicesOnDemand: Story = {
  args: argsOf([{ id: "by", value: "john.doe" }]),
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Space" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Space" })).toHaveFocus(),
    );
    await userEvent.type(
      screen.getByRole("combobox", { name: "Space" }),
      "nano_lab",
    );
    await userEvent.keyboard("{Enter}{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith([
      { id: "by", value: "john.doe" },
      { id: "space", value: "NANO_LAB" },
    ]);
  },
};

/** Only the projects in the space that is set. */
export const ProjectsOfSpace: Story = {
  args: argsOf([{ id: "space", value: "LAB" }]),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Project" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Project" })).toHaveFocus(),
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Project" }));
    const options = await screen.findAllByRole("option");
    for (const option of options)
      await expect(option).toHaveTextContent(/^\/LAB\//);
  },
};

/** The page still loads the search with the new space, so `fields` are old. */
export const ProjectsOfNewSpace: Story = {
  args: argsOf([]),
  render: function Render(args) {
    const [filters, setFilters] = useState(args.filters);
    return <FilterBar {...args} filters={filters} onChange={setFilters} />;
  },
  play: async (context) => {
    const { canvas, userEvent } = context;
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Space" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Space" })).toHaveFocus(),
    );
    await userEvent.type(
      screen.getByRole("combobox", { name: "Space" }),
      "lab",
    );
    await userEvent.click(await screen.findByRole("option", { name: "LAB" }));
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await ProjectsOfSpace.play?.(context);
  },
};

/** Opening the filter again tries again. */
export const ChoicesFailed: Story = {
  args: {
    ...argsOf([]),
    onLoadChoices: async () => {
      throw new Error("No answer");
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Space" }),
    );
    await screen.findByText(/Could not be loaded/);
  },
};

export const NoFilters: Story = {
  args: argsOf([]),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    const hint = await screen.findByText("Choose the object type first");
    await waitFor(() => expect(hint).toBeVisible());
  },
};

/** The parents have the same filters, which replace the list in the menu. */
export const ParentFilter: Story = {
  args: argsOf([TYPE, { id: "parent.type", value: "QUANTUM_DOT_SAMPLE" }]),
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Parent" }),
    );
    // The keyboard goes on in the new list.
    const back = await screen.findByRole("menuitem", { name: "Parent" });
    await waitFor(() => expect(back).toHaveFocus());
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Preparation notes" }),
    );
    await userEvent.type(
      await screen.findByRole("textbox", {
        name: "Parent › Preparation notes",
      }),
      "washed{Enter}",
    );
    await expect(args.onChange).toHaveBeenLastCalledWith([
      TYPE,
      { id: "parent.type", value: "QUANTUM_DOT_SAMPLE" },
      {
        id: "parent.p.QUANTUM_DOT_SAMPLE.PREPARATION_NOTES",
        value: "washed",
      },
    ]);
  },
};

/** One row; the button shows the others. */
export const Overflow: Story = {
  args: argsOf(MANY),
  decorators: [
    (Story) => (
      <div style={{ width: 640 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ args, canvas, userEvent }) => {
    // The list first measures itself, and replaces its buttons then.
    await waitFor(async () => {
      const more = canvas.queryByRole("button", { name: /more$/ });
      if (more) await userEvent.click(more);
      await expect(
        canvas.getByRole("button", { name: /^Preparation notes/ }),
      ).toBeVisible();
    });
    await userEvent.click(canvas.getByRole("button", { name: "Clear all" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
  },
};

/** The filters have a row of their own, so no button covers a long one. */
export const MobileFilters: Story = {
  args: argsOf(MANY),
  play: async ({ canvas, userEvent }) => {
    await waitFor(async () => {
      const more = canvas.queryByRole("button", { name: /(more|\d filters)$/ });
      if (more) await userEvent.click(more);
      await expect(
        canvas.getByRole("button", { name: /^Preparation notes/ }),
      ).toBeVisible();
    });
    const { bottom } = canvas
      .getByRole("button", { name: "Clear all" })
      .getBoundingClientRect();
    const { top } = canvas
      .getByRole("button", { name: /^Object type/ })
      .getBoundingClientRect();
    await expect(top).toBeGreaterThanOrEqual(bottom);
  },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const Mobile: Story = {
  args: argsOf(MANY),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Created by" }),
    );
    await expect(
      await screen.findByRole("combobox", { name: "Created by" }),
    ).toBeInTheDocument();
  },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
