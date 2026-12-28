import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  getMockState,
  HISTORY_IDS,
  mockStoredHistory,
  toEntityState,
} from "@/lib/mocks/mockHistory";
import { StateProperties } from "./StateProperties.client";

const state = getMockState(
  "OBJECT",
  HISTORY_IDS.OBJECT,
  "2024-01-15T12:00:00Z",
);
const never = mockStoredHistory([]);

const meta = {
  title: "Entities/History/StateProperties",
  component: StateProperties,
  parameters: { nextjs: { appDirectory: true } },
  args: { state },
} satisfies Meta<typeof StateProperties>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The same fields as on the page of the object, with the value of today. */
export const Default: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const size = canvasElement.querySelector(
      '[data-property="QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM"]',
    );
    await expect(size).toHaveAttribute("data-changed");
    await expect(size).toHaveTextContent(/4\s*Today: 4\.2/);

    await expect(canvas.getByText("Sample name")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Only differences" }),
    );
    await expect(canvas.queryByText("Sample name")).toBeNull();
    await expect(canvas.getByText("Particle size (nm)")).toBeVisible();
  },
};

/** What was empty shows only its value of today; there is nothing to use. */
export const EmptyThen: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvasElement.querySelector(
        '[data-property="QUANTUM_DOT_SAMPLE.QUALITY_SCORE"]',
      ),
    ).toHaveTextContent("Today: 92");
    await expect(
      canvas.queryByRole("link", { name: "Use this value for Quality score" }),
    ).toBeNull();
  },
};

/** Without the right to edit the object. */
export const ReadOnly: Story = {
  args: { state: { ...state, canEdit: false } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link", { name: /^Use this/ })).toBeNull();
  },
};

/** Nothing is different today, so there is nothing to filter. */
export const NoDifferences: Story = {
  args: {
    state: getMockState("OBJECT", HISTORY_IDS.OBJECT, "2026-02-01T00:00:00Z"),
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("checkbox")).toBeNull();
  },
};

export const NoValues: Story = {
  args: { state: toEntityState(never, never.registrationDate.getTime()) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No property had a value.")).toBeVisible();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
