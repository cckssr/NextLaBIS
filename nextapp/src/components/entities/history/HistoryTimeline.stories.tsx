import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { DEFAULT_HISTORY_VIEW } from "@/lib/history/historyView";
import {
  getMockHistory,
  HISTORY_IDS,
  longHistory,
  mockStoredHistory,
  toEntityHistory,
} from "@/lib/mocks/mockHistory";
import { HistoryTimeline } from "./HistoryTimeline.client";

const meta = {
  title: "Entities/History/HistoryTimeline",
  component: HistoryTimeline,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    history: getMockHistory("OBJECT", HISTORY_IDS.OBJECT),
    view: DEFAULT_HISTORY_VIEW,
  },
} satisfies Meta<typeof HistoryTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Newest first, and the registration last. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const days = canvas.getAllByRole("heading", { level: 2 });
    await expect(days[0]).toHaveTextContent("Saturday, Jan 10, 2026");
    await expect(days.at(-1)).toHaveTextContent("Monday, Jan 15, 2024");
    await expect(canvas.getAllByText("Current state")).toHaveLength(1);
    // Every item but the newest leads to its state.
    await expect(
      canvas.getAllByRole("link", { name: "Show state" }),
    ).toHaveLength(
      getMockHistory("OBJECT", HISTORY_IDS.OBJECT).items.length - 1,
    );
    await expect(
      canvas.queryByRole("link", { name: /^Show older/ }),
    ).toBeNull();
  },
};

export const Collection: Story = {
  args: { history: getMockHistory("COLLECTION", HISTORY_IDS.COLLECTION) },
};

export const Project: Story = {
  args: { history: getMockHistory("PROJECT", HISTORY_IDS.PROJECT) },
};

export const Dataset: Story = {
  args: { history: getMockHistory("DATASET", HISTORY_IDS.DATASET) },
};

export const German: Story = {
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Samstag, 10. Jan. 2026" }),
    ).toBeVisible();
  },
};

/** Saved in the evening in UTC, which is the next day for the user. */
export const NextDay: Story = {
  args: {
    history: toEntityHistory(
      mockStoredHistory([
        {
          type: "value",
          code: "QUANTUM_DOT_SAMPLE.QUALITY_SCORE",
          value: "92",
          from: 27 * 24 - 8.5,
          to: null,
          author: null,
        },
      ]),
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Today, Sunday, Mar 1, 2026" }),
    ).toBeVisible();
  },
};

/** The next ones are loaded with a link, which keeps the filters. */
export const ManyItems: Story = {
  args: {
    history: toEntityHistory(longHistory, { hidden: ["comments"] }),
    view: { ...DEFAULT_HISTORY_VIEW, hidden: ["comments"] },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Show older (70 entries)" }),
    ).toHaveAttribute(
      "href",
      "/object/20260202080000000-1/history?hide=comments&show=100",
    );
    await expect(canvas.queryByText("Current state")).toBeNull();
  },
};

/** Two filters can exclude each other. */
export const NothingMatches: Story = {
  args: {
    history: { ...getMockHistory("OBJECT", HISTORY_IDS.OBJECT), items: [] },
    view: { ...DEFAULT_HISTORY_VIEW, personId: "charles.li" },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Show all changes" }),
    ).toHaveAttribute("href", `/object/${HISTORY_IDS.OBJECT}/history`);
  },
};
