import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { startTransition } from "react";
import { expect, screen } from "storybook/test";

import {
  getKindPropertiesMock,
  getSearchPageDataMock,
} from "@/lib/search/mockProvider";
import { EMPTY_SEARCH, type SearchQuery } from "@/lib/search/searchQuery";
import { SearchPage } from "./SearchPage.client";

/** What the page gets for a search. */
function argsOf(patch: Partial<SearchQuery>) {
  return getSearchPageDataMock({ ...EMPTY_SEARCH, ...patch });
}

const meta = {
  title: "Search/SearchPage",
  component: SearchPage,
  parameters: { layout: "padded", nextjs: { appDirectory: true } },
  args: {
    ...argsOf({ text: "cdse" }),
    onLoadProperties: async (kind) => getKindPropertiesMock(kind),
  },
} satisfies Meta<typeof SearchPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A new text is another address, so the back button leads to the one before. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("searchbox", { name: "Search for" });
    await expect(field).toHaveValue("cdse");
    await userEvent.clear(field);
    await userEvent.type(field, "uv vis{Enter}");
    await expect(getRouter().push).toHaveBeenLastCalledWith(
      "/search?q=uv+vis",
      { scroll: false },
    );
  },
};

/**
 * Two changes one after the other: the second one keeps the first, even if the
 * server has not answered yet. A text that is typed belongs to both.
 */
export const QuickChanges: Story = {
  args: argsOf({
    text: "qd",
    kind: "OBJECT",
    filters: [
      { id: "space", value: "SPACE_ONE" },
      { id: "created", value: "2020-01-01.." },
    ],
  }),
  play: async ({ canvas, userEvent }) => {
    // The server does not answer until the end of the story.
    const answer = Promise.withResolvers<void>();
    getRouter().push.mockImplementation(() =>
      startTransition(() => answer.promise),
    );
    await userEvent.type(canvas.getByRole("searchbox"), " dots");
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove filter Space" }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove filter Creation date" }),
    );
    await expect(getRouter().push).toHaveBeenLastCalledWith(
      "/search?q=qd+dots&kind=object",
      { scroll: false },
    );
    answer.resolve();
  },
};

/** Each word costs time on the server, so there is a limit. */
export const TooManyWords: Story = {
  args: argsOf({ text: "one two three four five six seven" }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(/first 6 words/);
  },
};

/** Before anything was searched for: examples, each a link to its results. */
export const Empty: Story = {
  args: argsOf({}),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("searchbox")).toHaveFocus();
    await expect(canvas.getByRole("link", { name: "spectro" })).toHaveAttribute(
      "href",
      "/search?q=spectro",
    );
  },
};

export const TooShort: Story = {
  args: argsOf({ text: "a" }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/at least 2/);
  },
};

export const NothingFound: Story = {
  args: argsOf({ text: "quantun" }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/Nothing found/);
  },
};

/** The second page, sorted by code. */
export const SecondPage: Story = {
  args: argsOf({
    text: "qd",
    kind: "OBJECT",
    sort: { field: "code", descending: false },
    page: 2,
  }),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/^51–100 of/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(getRouter().push).toHaveBeenLastCalledWith(
      "/search?q=qd&kind=object&sort=code&page=3",
      { scroll: true },
    );
  },
};

const filtered = argsOf({
  kind: "OBJECT",
  filters: [
    { id: "type", value: "QUANTUM_DOT_SAMPLE" },
    { id: "p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM", value: "2..6" },
  ],
});

/** Filters need no text. Each property among them is a column. */
export const Filtered: Story = {
  args: filtered,
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("columnheader", { name: /Particle size/ }),
    ).toBeVisible();
    // The properties belong to the type, so they go with it.
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove filter Object type" }),
    );
    await expect(getRouter().push).toHaveBeenLastCalledWith(
      "/search?kind=object",
      { scroll: false },
    );
  },
};

/** Only objects have such parents, so no other kind is offered. */
export const FilteredByParent: Story = {
  args: argsOf({
    kind: "OBJECT",
    filters: [{ id: "parent.type", value: "QUANTUM_DOT_SAMPLE" }],
  }),
  play: async ({ canvas }) => {
    const kinds = canvas.getByRole("navigation", { name: "Kinds of results" });
    await expect(kinds).toHaveTextContent(/^Objects[1-9]\d*$/);
  },
};

/** A new filter starts with its inputs; it is applied with the button. */
export const AddFilter: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Creation date" }),
    );
    const from = await screen.findByLabelText("Creation date from");
    await userEvent.type(from, "2024-01-15");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await expect(getRouter().push).toHaveBeenLastCalledWith(
      expect.stringContaining("/search?q=cdse&created=2024-01-15.."),
      { scroll: false },
    );
  },
};

/** An old link can have a filter that no longer fits. */
export const UnknownFilter: Story = {
  args: argsOf({
    text: "cdse",
    kind: "OBJECT",
    filters: [{ id: "p.GONE", value: "2..6" }],
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(/no filter GONE/);
  },
};

/** The searched properties are columns; those of the parent are not. */
export const Advanced: Story = {
  args: argsOf({
    kind: "OBJECT",
    where:
      "p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM between 4 and 6 or parent (code ends 001)",
  }),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("columnheader", { name: /Particle Size/i }),
    ).toBeVisible();
    // A form with "or" cannot become a simple search.
    await expect(canvas.getByRole("radio", { name: "Simple" })).toBeDisabled();
  },
};

/** The filters become conditions, and the other way round. */
export const ToAdvanced: Story = {
  args: argsOf({
    text: "qd",
    kind: "OBJECT",
    filters: [
      { id: "created", value: "2020-01-01.." },
      { id: "parent.text", value: "A" },
    ],
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Advanced" }));
    const [href] = getRouter().push.mock.lastCall ?? [];
    await expect(
      new URL(href ?? "", "http://a").searchParams.get("where"),
    ).toBe(
      "any contains qd and created >= 2020-01-01 and parent (code contains A or name contains A)",
    );
  },
};

export const ToSimple: Story = {
  args: argsOf({
    kind: "OBJECT",
    where: "any contains qd and tag not in (a, b)",
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Simple" }));
    await expect(getRouter().push).toHaveBeenLastCalledWith(
      "/search?q=qd&kind=object&tag=%21a%2Cb",
      { scroll: false },
    );
  },
};

/** A chosen property is there even if no result has a value. */
export const ChosenColumns: Story = {
  args: argsOf({
    text: "qd_b1",
    kind: "OBJECT",
    columns: [
      "QUANTUM_DOT_SAMPLE.CORE_MATERIAL",
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE",
    ],
  }),
  play: async ({ canvas }) => {
    for (const name of [/core material/i, /quality score/i])
      await expect(canvas.getByRole("columnheader", { name })).toBeVisible();
  },
};

/** What the button in the header leads to. */
export const AdvancedStart: Story = {
  args: argsOf({ kind: "OBJECT", where: "" }),
};

/** Without the wrong condition, it would find something else. */
export const AdvancedWithMistake: Story = {
  args: argsOf({ kind: "OBJECT", where: "code starts QD or p.GONE is empty" }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Not searched: There is no field GONE.",
    );
    await expect(canvas.queryByRole("table")).toBeNull();
  },
};

export const FilteredMobile: Story = {
  args: filtered,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
