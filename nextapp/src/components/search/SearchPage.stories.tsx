import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect } from "storybook/test";

import { getSearchPageMock } from "@/lib/search/mockProvider";
import { EMPTY_SEARCH, type SearchQuery } from "@/lib/search/searchQuery";
import { SearchPage } from "./SearchPage.client";

/** What the page gets for a search. */
function argsOf(patch: Partial<SearchQuery>) {
  const query = { ...EMPTY_SEARCH, ...patch };
  return { query, result: getSearchPageMock(query) };
}

const meta = {
  title: "Search/SearchPage",
  component: SearchPage,
  parameters: { layout: "padded", nextjs: { appDirectory: true } },
  args: argsOf({ text: "cdse" }),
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

/** Before anything was searched for: examples, each a link to its results. */
export const Empty: Story = {
  args: { query: EMPTY_SEARCH, result: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "spectro" })).toHaveAttribute(
      "href",
      "/search?q=spectro",
    );
  },
};

export const TooShort: Story = {
  args: { query: { ...EMPTY_SEARCH, text: "a" }, result: null },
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

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
