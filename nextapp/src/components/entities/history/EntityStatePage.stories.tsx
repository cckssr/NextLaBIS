import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import {
  getMockState,
  HISTORY_IDS,
  toEntityState,
  unusualHistory,
} from "@/lib/mocks/mockHistory";
import { Breadcrumbs } from "../page/Breadcrumbs.client";
import { EntityStatePage } from "./EntityStatePage.server";

const meta = {
  title: "Entities/History/EntityStatePage",
  component: EntityStatePage,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    // When one of its datasets was registered.
    state: getMockState("OBJECT", HISTORY_IDS.OBJECT, "2024-01-17T14:30:00Z"),
    breadcrumbs: (
      <Breadcrumbs crumbs={getBreadcrumbsMock("OBJECT", HISTORY_IDS.OBJECT)} />
    ),
  },
} satisfies Meta<typeof EntityStatePage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An object when it was measured ([#325](https://github.com/cckssr/NextLaBIS/issues/325)). */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/\d properties are different today\.$/),
    ).toBeVisible();
    await expect(
      canvas.getByText(/no old values of computed properties: Band gap/),
    ).toBeVisible();
  },
};

/** The last item of the history. */
export const NothingChangedSince: Story = {
  args: {
    state: getMockState("OBJECT", HISTORY_IDS.OBJECT, "2026-02-01T00:00:00Z"),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/Nothing has changed since\.$/),
    ).toBeVisible();
  },
};

/** openBIS keeps only what is in a project, not its description. */
export const Project: Story = {
  args: {
    state: getMockState("PROJECT", HISTORY_IDS.PROJECT, "2024-01-20T00:00:00Z"),
    breadcrumbs: null,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("heading", { name: "Properties" }),
    ).toBeNull();
  },
};

/** A value of a property that the type does not have any more. */
export const FormerProperty: Story = {
  args: {
    state: toEntityState(
      unusualHistory,
      unusualHistory.registrationDate.getTime() + 30 * 3_600_000,
    ),
    breadcrumbs: null,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(
        /FORMER_PROPERTY, which the type no longer has, was a\./,
      ),
    ).toBeVisible();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
