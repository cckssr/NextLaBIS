import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { SearchKindNav } from "./SearchKindNav.client";

const meta = {
  title: "Search/SearchKindNav",
  component: SearchKindNav,
  parameters: { layout: "padded" },
  args: {
    query: { ...EMPTY_SEARCH, text: "cdse" },
    result: {
      kind: "OBJECT",
      counts: { OBJECT: 214, COLLECTION: 4, DATASET: 12, PROJECT: 1, SPACE: 1 },
    },
  },
} satisfies Meta<typeof SearchKindNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: /Collections/ }),
    ).toHaveAttribute("href", "/search?q=cdse&kind=collection");
    await expect(canvas.getByRole("link", { name: /Objects/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
};

/** Kinds without results are left out, except for the one the user chose. */
export const FewKinds: Story = {
  args: {
    query: { ...EMPTY_SEARCH, text: "cdse", kind: "DATASET" },
    result: {
      kind: "DATASET",
      counts: { OBJECT: 3, COLLECTION: 0, DATASET: 0, PROJECT: 0, SPACE: 0 },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
