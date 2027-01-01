import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { DEFAULT_HISTORY_VIEW } from "@/lib/history/historyView";
import {
  getMockHistory,
  HISTORY_IDS,
  mockStoredHistory,
  toEntityHistory,
} from "@/lib/mocks/mockHistory";
import { Breadcrumbs } from "../page/Breadcrumbs.client";
import { EntityHistoryPage } from "./EntityHistoryPage.server";

const meta = {
  title: "Entities/History/EntityHistoryPage",
  component: EntityHistoryPage,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    history: getMockHistory("OBJECT", HISTORY_IDS.OBJECT),
    view: DEFAULT_HISTORY_VIEW,
    breadcrumbs: (
      <Breadcrumbs crumbs={getBreadcrumbsMock("OBJECT", HISTORY_IDS.OBJECT)} />
    ),
  },
} satisfies Meta<typeof EntityHistoryPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every change of an object ([#319](https://github.com/cckssr/NextLaBIS/issues/319)). */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 1, name: "History" }),
    ).toBeVisible();
    await expect(
      canvas.getByText(/^openBIS does not record freezing, tags, or files/),
    ).toBeVisible();
  },
};

export const Project: Story = {
  args: {
    history: getMockHistory("PROJECT", HISTORY_IDS.PROJECT),
    breadcrumbs: (
      <Breadcrumbs
        crumbs={getBreadcrumbsMock("PROJECT", HISTORY_IDS.PROJECT)}
      />
    ),
  },
};

/** How one property developed. */
export const OneProperty: Story = {
  args: {
    history: getMockHistory("OBJECT", HISTORY_IDS.OBJECT, {
      field: "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM",
    }),
    view: {
      ...DEFAULT_HISTORY_VIEW,
      field: "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM",
    },
  },
};

/** Nothing happened since the registration. */
export const NeverChanged: Story = {
  args: {
    history: toEntityHistory(mockStoredHistory([])),
    breadcrumbs: null,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Registered")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
