import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, screen } from "storybook/test";

import { DEFAULT_HISTORY_VIEW } from "@/lib/history/historyView";
import {
  getMockHistory,
  HISTORY_IDS,
  mockStoredHistory,
  toEntityHistory,
} from "@/lib/mocks/mockHistory";
import { HistoryFilters } from "./HistoryFilters.client";

const PAGE = `/object/${HISTORY_IDS.OBJECT}/history`;

const meta = {
  title: "Entities/History/HistoryFilters",
  component: HistoryFilters,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    history: getMockHistory("OBJECT", HISTORY_IDS.OBJECT),
    view: DEFAULT_HISTORY_VIEW,
  },
} satisfies Meta<typeof HistoryFilters>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each filter opens another address of the page. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Datasets (2)" }),
    );
    await expect(getRouter().replace).toHaveBeenLastCalledWith(
      `${PAGE}?hide=datasets`,
      { scroll: false },
    );
    await userEvent.click(canvas.getByRole("combobox", { name: "Property" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Quality score" }),
    );
    await expect(getRouter().replace).toHaveBeenLastCalledWith(
      `${PAGE}?field=QUANTUM_DOT_SAMPLE.QUALITY_SCORE`,
      { scroll: false },
    );
  },
};

export const Hidden: Story = {
  args: { view: { ...DEFAULT_HISTORY_VIEW, hidden: ["datasets", "moves"] } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "Moves (1)" }),
    ).not.toBeChecked();
  },
};

/** Of a single property, there are no other kinds of changes. */
export const OneProperty: Story = {
  args: {
    view: {
      ...DEFAULT_HISTORY_VIEW,
      field: "QUANTUM_DOT_SAMPLE.QUALITY_SCORE",
      personId: "jane.doe",
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Property" }),
    ).toHaveValue("Quality score");
    for (const chip of canvas.getAllByRole("checkbox"))
      await expect(chip).toBeDisabled();
  },
};

/** Nothing to choose from. */
export const NothingToFilter: Story = {
  args: { history: toEntityHistory(mockStoredHistory([])) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("combobox")).toBeNull();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
