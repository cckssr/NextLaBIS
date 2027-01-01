import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { getSearchPageMock } from "@/lib/search/mockProvider";
import { EMPTY_SEARCH, type SearchQuery } from "@/lib/search/searchQuery";
import { SearchResults } from "./SearchResults.client";

function argsOf(patch: Partial<SearchQuery>) {
  const query = { ...EMPTY_SEARCH, ...patch };
  return { query, result: getSearchPageMock(query) };
}

const meta = {
  title: "Search/SearchResults",
  component: SearchResults,
  parameters: { layout: "padded" },
  args: { ...argsOf({ text: "cdse" }), onChange: fn() },
} satisfies Meta<typeof SearchResults>;

export default meta;
type Story = StoryObj<typeof meta>;

/** "Found in" names the value; the words are bold in all columns. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getAllByRole("cell", { name: /^Core material:\s*CdSe/ }).length,
    ).toBeGreaterThan(0);
    await userEvent.click(canvas.getByRole("button", { name: "Code" }));
    await expect(args.onChange).toHaveBeenLastCalledWith({
      kind: "OBJECT",
      sort: { field: "code", descending: false },
    });
  },
};

/** Spaces and projects have only a code, so the other columns are left out. */
export const Projects: Story = {
  args: argsOf({ text: "qd", kind: "PROJECT" }),
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("columnheader", { name: "Type" }),
    ).toBeNull();
  },
};

export const Datasets: Story = {
  args: argsOf({ text: "spectr", kind: "DATASET" }),
};

/** The rows before stay while others are loading. */
export const Loading: Story = { args: { isLoading: true } };

/** An old link can name a page that is gone. */
export const PageTooHigh: Story = {
  args: argsOf({ text: "cdse", page: 9 }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No more results")).toBeVisible();
  },
};

export const NothingFound: Story = { args: argsOf({ text: "quantun" }) };
