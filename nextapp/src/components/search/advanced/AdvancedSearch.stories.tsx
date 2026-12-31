import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { formatQuery } from "@/lib/search/advanced/queryText";
import type { QueryGroup } from "@/lib/search/advanced/queryTree";
import {
  getFilterChoicesMock,
  getKindPropertiesMock,
  getSearchPageDataMock,
} from "@/lib/search/mockProvider";
import type { AdvancedForm } from "@/lib/search/model";
import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { AdvancedSearch } from "./AdvancedSearch.client";

function formOf(where: string): AdvancedForm {
  const { advanced } = getSearchPageDataMock({ ...EMPTY_SEARCH, where });
  if (!advanced) throw new Error("No advanced search");
  return advanced;
}

const onSearch = fn();
const lastSearch = () => {
  const [kind, tree] = onSearch.mock.lastCall as [string, QueryGroup];
  return `${kind}: ${formatQuery(tree)}`;
};

const meta = {
  title: "Search/Advanced/AdvancedSearch",
  component: AdvancedSearch,
  parameters: { layout: "padded" },
  args: {
    kind: "OBJECT",
    form: formOf(""),
    onSearch,
    onLoadChoices: async (source) => getFilterChoicesMock(source),
    onLoadProperties: async (kind) => getKindPropertiesMock(kind),
  },
} satisfies Meta<typeof AdvancedSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Starts with the most common condition, ready to type. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const value = canvas.getByRole("textbox", { name: "Any field: value" });
    await expect(value).toHaveFocus();
    await userEvent.type(value, "toluene{Enter}");
    await expect(lastSearch()).toBe("OBJECT: any contains toluene");
  },
};

/** A condition in a group of its own, from the start to the search. */
export const Build: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard("dots");
    await userEvent.click(canvas.getByRole("button", { name: "Group" }));
    const field = canvas.getAllByRole("combobox", { name: "Field" })[1];
    await expect(field).toHaveFocus();
    await userEvent.type(field, "particle size");
    await userEvent.click(
      await screen.findByRole("option", { name: /particle size/i }),
    );
    await userEvent.type(canvas.getByRole("textbox", { name: /from/ }), "2,5");
    await userEvent.type(canvas.getByRole("textbox", { name: /: to/ }), "6");
    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await expect(lastSearch()).toBe(
      "OBJECT: any contains dots and (p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM between 2.5 and 6)",
    );
  },
};

/** Explains groups and patterns, with examples that fill the form. */
export const Help: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "How to build a search" }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: "Without a name" }),
      ).toBeVisible(),
    );
  },
};

/** Nested groups, and one about the parent. */
export const Complex: Story = {
  args: {
    form: formOf(
      "type is QUANTUM_DOT_SAMPLE and p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM between 2.5 and 6 and created last 30 day and (p.QUANTUM_DOT_SAMPLE.CORE_MATERIAL in (CDSE, INP) or code like QD-2?-* or p.QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT is empty) and parent (type is CHEMICAL and code starts PRE)",
    ),
  },
};

export const ComplexMobile: Story = {
  ...Complex,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** What is switched off stays in the form and in the address. */
export const SwitchOff: Story = {
  args: { form: formOf("code starts QD and (name is empty or tag is a)") },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "More for this group" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Switch off" }),
    );
    await expect(
      canvas.getByText("Objects where Code starts with “QD”"),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await expect(lastSearch()).toBe(
      "OBJECT: code starts QD and off ((name is empty or tag is a))",
    );
  },
};

/** Nothing is searched until every condition makes sense. */
export const WithMistakes: Story = {
  args: { form: formOf("code is A and created > 2026-01-01") },
  play: async ({ canvas, userEvent, args }) => {
    onSearch.mockClear();
    const day = canvas.getByRole("textbox", { name: "Creation date: value" });
    await userEvent.clear(day);
    await userEvent.type(day, "soon");
    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Enter a day, e.g. 2026-02-12",
    );
    await expect(args.onSearch).not.toHaveBeenCalled();
  },
};

/** Starts again, and also empties the address. */
export const Clear: Story = {
  args: { form: formOf("code is A and name is empty") },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(lastSearch()).toBe("OBJECT: ");
    await expect(
      canvas.getByRole("textbox", { name: "Any field: value" }),
    ).toHaveFocus();
  },
};

/** Only the properties that are used already can be chosen then. */
export const PropertiesFailed: Story = {
  args: { onLoadProperties: async () => Promise.reject(new Error("offline")) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      /could not be loaded/,
    );
  },
};
