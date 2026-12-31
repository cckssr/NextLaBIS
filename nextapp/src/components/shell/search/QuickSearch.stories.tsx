import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { searchEntitiesMock } from "@/lib/search/mockProvider";
import {
  clearRecentSearches,
  readRecentSearches,
  rememberSearch,
} from "@/lib/search/recentSearches";
import { QuickSearch } from "./QuickSearch.client";

const USER = "story";

/** Stays on the story when a result is opened. */
const stopNavigation = (event: MouseEvent) => {
  if (event.target instanceof Element && event.target.closest("a"))
    event.preventDefault();
};

const meta = {
  title: "Shell/Search/QuickSearch",
  component: QuickSearch,
  parameters: {
    layout: "fullscreen",
    docs: { story: { inline: false, height: "600px" } },
  },
  args: {
    opened: true,
    onClose: fn(),
    onSearch: async (text) => searchEntitiesMock(text),
    userId: USER,
  },
  // Stories share the storage of the browser tab.
  beforeEach: () => {
    clearRecentSearches(USER);
    window.addEventListener("click", stopNavigation, { capture: true });
    return () =>
      window.removeEventListener("click", stopNavigation, { capture: true });
  },
} satisfies Meta<typeof QuickSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The window is outside of the canvas. */
const findField = () => screen.findByRole("searchbox", { name: "Search" });
const findResults = async () =>
  within(await screen.findByRole("list", { name: "Results" }));

/** Before typing: only a tip. The field has the focus. */
export const Default: Story = {
  play: async () => {
    const field = await findField();
    await waitFor(() => expect(field).toHaveFocus());
    await expect(
      screen.queryByRole("list", { name: "Recent searches" }),
    ).toBeNull();
  },
};

/**
 * What is named like the text comes first; Enter opens it. The other lines say
 * where the words were found.
 */
export const Results: Story = {
  play: async ({ userEvent }) => {
    await userEvent.type(await findField(), "cdse dots");
    const results = await findResults();
    await expect(results.getAllByRole("link").length).toBeGreaterThan(1);
    await expect(results.getAllByRole("link")[0]).toHaveTextContent(
      /CdSe quantum dot/,
    );
  },
};

/** The search remembers what led to a result, for this user. */
export const OpenWithEnter: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.type(await findField(), "cdse dots");
    await findResults();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(/result/),
    );
    await userEvent.keyboard("{Enter}");
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(readRecentSearches(USER)).toEqual(["cdse dots"]);
  },
};

/** With Tab after the field, also before typing; it takes the text along. */
export const AdvancedSearch: Story = {
  play: async ({ args, userEvent }) => {
    const field = await findField();
    await waitFor(() => expect(field).toHaveFocus());
    const link = screen.getByRole("link", { name: "Advanced search" });
    await expect(link).toHaveAttribute("href", "/search?kind=object&where=");
    await expect(link.offsetHeight).toBe(field.offsetHeight);
    await userEvent.type(field, "cdse dots");
    await findResults();
    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(link).toHaveAttribute(
      "href",
      "/search?kind=object&where=any+contains+cdse+and+any+contains+dots",
    );
    // Enter opens this link then, not the first result.
    let opened: string | null = null;
    link.addEventListener("click", () => (opened = link.getAttribute("href")));
    await userEvent.keyboard("{Enter}");
    await expect(opened).toBe(link.getAttribute("href"));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** Enter right after a code, before the results are there. */
export const Scanner: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.type(await findField(), "QD_B1_001{Enter}");
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
    await expect(readRecentSearches(USER)).toEqual(["QD_B1_001"]);
  },
};

/** The same with a text that fits to many: the user has to choose. */
export const EnterTooEarly: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.type(await findField(), "quantum{Enter}");
    await findResults();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

/** The arrow keys lead from the field through the results and back. */
export const ArrowKeys: Story = {
  play: async ({ userEvent }) => {
    const field = await findField();
    await userEvent.type(field, "quantum");
    const [first, second] = (await findResults()).getAllByRole("link");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(second).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(first).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(field).toHaveFocus();
  },
};

/** More match than the list has room for; the search page has all of them. */
export const ManyResults: Story = {
  play: async ({ userEvent }) => {
    await userEvent.type(await findField(), "qd");
    await expect(
      await screen.findByRole("link", { name: "Show all results" }),
    ).toHaveAttribute("href", "/search?q=qd");
    await expect((await findResults()).getAllByRole("link")).toHaveLength(8);
  },
};

/** One click searches again. */
export const RecentSearches: Story = {
  beforeEach: () => {
    for (const text of ["UV-Vis", "QD_B1", "cdse dots"])
      rememberSearch(USER, text);
  },
  play: async ({ userEvent }) => {
    const recent = within(
      await screen.findByRole("list", { name: "Recent searches" }),
    );
    await userEvent.click(recent.getByRole("button", { name: "cdse dots" }));
    await expect(await findField()).toHaveValue("cdse dots");
    await findResults();
  },
};

/** For a shared computer. */
export const ClearRecentSearches: Story = {
  ...RecentSearches,
  play: async ({ userEvent }) => {
    await userEvent.click(await screen.findByRole("button", { name: "Clear" }));
    await expect(
      screen.queryByRole("list", { name: "Recent searches" }),
    ).toBeNull();
    await expect(await findField()).toHaveFocus();
    await expect(readRecentSearches(USER)).toEqual([]);
  },
};

/** Says what can be done about it; Enter leads to the search page. */
export const NothingFound: Story = {
  play: async ({ userEvent }) => {
    await userEvent.type(await findField(), "quantun");
    await expect(await screen.findByText(/Nothing found/)).toBeVisible();
    await expect(
      screen.getByRole("link", { name: /^Search for any part of a word/ }),
    ).toHaveAttribute("href", "/search?q=quantun");
  },
};

/** On the page of a space, project, or collection: also only in there. */
export const OnProjectPage: Story = {
  args: { page: { kind: "PROJECT", id: "20240101-1" } },
  play: async ({ userEvent }) => {
    await userEvent.type(await findField(), "cdse");
    await expect(
      await screen.findByRole("link", { name: "Search only in this project" }),
    ).toHaveAttribute("href", "/search?q=cdse&project=20240101-1");
  },
};

export const Searching: Story = {
  args: { onSearch: () => new Promise(() => {}) },
  play: async ({ userEvent }) => {
    await userEvent.type(await findField(), "cdse");
    await expect(await screen.findByText("Searching…")).toBeVisible();
  },
};

export const Failed: Story = {
  args: {
    onSearch: async () => {
      throw new Error("HTTP status 502");
    },
  },
  play: async ({ userEvent }) => {
    await userEvent.type(await findField(), "cdse");
    await expect(await screen.findByText(/The search failed/)).toBeVisible();
  },
};

/** An answer that comes late does not replace the one to the current text. */
export const LateAnswer: Story = {
  args: {
    onSearch: (text) =>
      new Promise((resolve) =>
        setTimeout(
          () => resolve(searchEntitiesMock(text)),
          text === "quantum" ? 700 : 0,
        ),
      ),
  },
  play: async ({ userEvent }) => {
    const field = await findField();
    await userEvent.type(field, "quantum");
    await new Promise((resolve) => setTimeout(resolve, 400));
    await userEvent.clear(field);
    await userEvent.type(field, "QD_B1_001");
    const results = await findResults();
    await new Promise((resolve) => setTimeout(resolve, 700));
    await expect(results.getAllByRole("link")[0]).toHaveTextContent(
      "QD_B1_001",
    );
  },
};

/** Covers the whole screen, so that the keyboard leaves room for results. */
export const Mobile: Story = {
  ...Results,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async (context) => {
    await Results.play?.(context);
    const { width } = screen.getByRole("dialog").getBoundingClientRect();
    await expect(width).toBe(window.innerWidth);
    // Only an icon here.
    await expect(
      screen.getByRole("link", { name: "Advanced search" }),
    ).toHaveTextContent(/^$/);
  },
};
