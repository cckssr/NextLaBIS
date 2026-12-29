import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import type { EntityHistory, HistoryItem } from "@/lib/history/model";
import {
  getMockHistory,
  HISTORY_IDS,
  scriptHistory,
  toEntityHistory,
  unusualHistory,
} from "@/lib/mocks/mockHistory";
import { HistoryEntry } from "./HistoryEntry.client";

const object = getMockHistory("OBJECT", HISTORY_IDS.OBJECT);

function argsOf(
  { items, assignments, names }: EntityHistory,
  matches: (item: HistoryItem) => boolean,
) {
  const item = items.find(matches);
  if (!item) throw new Error("The mock history has no such item");
  return { item, assignments, names };
}

const meta = {
  title: "Entities/History/HistoryEntry",
  component: HistoryEntry,
  parameters: { nextjs: { appDirectory: true } },
  args: argsOf(object, ({ person }) => person?.userId === "bob.smith"),
} satisfies Meta<typeof HistoryEntry>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Dr. Smith")).toBeVisible();
    await expect(canvas.getByText("3:20 PM")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const Current: Story = { args: { isCurrent: true } };

/** Leads to everything as it was after the save. */
export const WithState: Story = {
  args: { stateHref: `/object/${HISTORY_IDS.OBJECT}/history/1733840400000` },
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole("link", { name: "Show state" }),
    ).toHaveAttribute("href", args.stateHref);
  },
};

/** Several saves show what is different in the end; each one opens below. */
export const Series: Story = {
  args: argsOf(object, ({ saveCount }) => saveCount > 1),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("10:12 AM – 10:19 AM")).toBeVisible();
    await expect(canvas.getByText("3 saves")).toBeVisible();
    await expect(canvas.queryByText("4.1")).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show each save" }),
    );
    await expect(canvas.getAllByText("4.1")).toHaveLength(2);
  },
};

/** The browser gets only the last 50 saves. The start is on the day before. */
export const LongSeries: Story = {
  args: argsOf(
    toEntityHistory(scriptHistory),
    ({ saveCount }) => saveCount > 1,
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/^Feb 2, 2026, 11:00 PM – /)).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show each save" }),
    );
    await expect(canvas.getByText("92 older ones are not shown")).toBeVisible();
  },
};

/** Someone changed a value and changed it back. */
export const NoDifference: Story = {
  args: argsOf(
    toEntityHistory(unusualHistory),
    ({ changes, saveCount }) => saveCount > 1 && changes.length === 0,
  ),
};

/** openBIS does not know who removed a link; the text says why. */
export const PersonNotRecorded: Story = {
  args: argsOf(object, ({ person }) => person === null),
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByText("Person not recorded")).toBeVisible();
    await waitFor(() =>
      expect(screen.getByText(/^openBIS does not store who/)).toBeVisible(),
    );
  },
};

/** One line at first, because every value is new. */
export const Registration: Story = {
  args: argsOf(object, ({ isRegistration }) => isRegistration),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/^Registered with \d+ values/)).toBeVisible();
    await expect(canvas.queryByText("Sample name")).toBeNull();
    const button = canvas.getByRole("button", { name: "Show details" });
    await userEvent.click(button);
    await expect(canvas.getByText("Sample name")).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "true");
  },
};

/** In the history of one property, its first value shows at once. */
export const RegisteredValue: Story = {
  args: {
    ...argsOf(
      getMockHistory("OBJECT", HISTORY_IDS.OBJECT, {
        field: "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM",
      }),
      ({ isRegistration }) => isRegistration,
    ),
    showRegistered: true,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Particle size (nm)")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
