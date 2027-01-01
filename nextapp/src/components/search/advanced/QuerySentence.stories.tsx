import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { parseQuery } from "@/lib/search/advanced/queryText";
import { EMPTY_GROUP } from "@/lib/search/advanced/queryTree";
import { getSearchPageDataMock } from "@/lib/search/mockProvider";
import { EMPTY_SEARCH } from "@/lib/search/searchQuery";
import { QuerySentence } from "./QuerySentence.client";

function argsOf(where: string) {
  const data = getSearchPageDataMock({ ...EMPTY_SEARCH, where });
  return {
    tree: parseQuery(where).query ?? EMPTY_GROUP,
    fieldsOf: (kind: "OBJECT" | "COLLECTION" | "DATASET") =>
      data.advanced?.fields[kind] ?? [],
  };
}

const meta = {
  title: "Search/Advanced/QuerySentence",
  component: QuerySentence,
  parameters: { layout: "padded" },
  args: {
    kind: "OBJECT",
    ...argsOf(
      "type is QUANTUM_DOT_SAMPLE and (p.QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM between 2 and 6 or created last 1 month)",
    ),
  },
} satisfies Meta<typeof QuerySentence>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Objects where/)).toHaveTextContent(
      "Objects where Object type is one of QUANTUM_DOT_SAMPLE and (Particle size (nm) is between 2 and 6 or Creation date is in the last 1 month)",
    );
  },
};

/** "Not" also finds what has no value. */
export const Not: Story = {
  args: argsOf(
    "p.QUANTUM_DOT_SAMPLE.CORE_MATERIAL is not CDSE and not (code ends 1 or code ends 2)",
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Objects where/)).toHaveTextContent(
      /\(or is empty\) and not \(/,
    );
  },
};

export const Related: Story = {
  args: argsOf("parent (parent (code starts A) or child ()) and collection ()"),
};
