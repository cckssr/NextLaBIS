import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { NEW_CONDITION, newGroup } from "@/lib/search/advanced/editQuery";
import { parseQuery } from "@/lib/search/advanced/queryText";
import { EMPTY_GROUP } from "@/lib/search/advanced/queryTree";
import {
  getKindPropertiesMock,
  getSearchPageDataMock,
} from "@/lib/search/mockProvider";
import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { QueryGroupEditor } from "./QueryGroupEditor.client";

const groupOf = (where: string) => parseQuery(where).query ?? EMPTY_GROUP;
const { advanced } = getSearchPageDataMock({ ...EMPTY_SEARCH, where: "" });

const meta = {
  title: "Search/Advanced/QueryGroupEditor",
  component: QueryGroupEditor,
  parameters: { layout: "padded" },
  args: {
    kind: "OBJECT",
    path: [0],
    group: groupOf("code starts QD or name is empty"),
    context: {
      fields: advanced?.fields ?? { OBJECT: [], COLLECTION: [], DATASET: [] },
      properties: { OBJECT: getKindPropertiesMock("OBJECT") },
      mistakes: {},
      isFull: false,
    },
    onChange: fn(),
  },
} satisfies Meta<typeof QueryGroupEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Condition" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([0], {
      ...args.group,
      items: [...args.group.items, NEW_CONDITION],
    });
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Remove condition" })[0],
    );
    await expect(args.onChange).toHaveBeenLastCalledWith([0, 0], null);
  },
};

/** The conditions are about the parent, not about the results. */
export const Related: Story = {
  args: {
    group: {
      ...groupOf("created this year and code starts PRECURSOR"),
      relation: "parent",
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Related" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Has a collection …" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith([0], {
      ...args.group,
      items: [...args.group.items, newGroup("all", "collection")],
    });
  },
};

/** Without conditions, any parent will do. */
export const AnyRelated: Story = {
  args: { group: { ...EMPTY_GROUP, relation: "parent" } },
};

/** openBIS cannot search for what has no such parent, so it is not offered. */
export const NoneOfThese: Story = {
  args: { group: { ...groupOf("code starts QD"), combine: "none" } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Related" })).toBeNull();
  },
};

export const Nested: Story = {
  args: {
    group: groupOf(
      "code starts QD or (name is empty and (created this year or not (tag is a)))",
    ),
  },
};

export const WithMistake: Story = {
  args: {
    group: {
      ...EMPTY_GROUP,
      relation: "parent",
      items: [{ ...NEW_CONDITION, field: "code" }],
    },
    context: {
      ...meta.args.context,
      mistakes: {
        "0": "openBIS cannot search for this in “none of these”",
        "0.0": "Enter a value",
      },
    },
  },
};

/** The limit of conditions is reached. */
export const Full: Story = {
  args: { context: { ...meta.args.context, isFull: true } },
};
