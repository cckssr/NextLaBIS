import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import type { EntityHistory } from "@/lib/history/model";
import {
  getMockHistory,
  HISTORY_IDS,
  scriptHistory,
  toEntityHistory,
  unusualHistory,
} from "@/lib/mocks/mockHistory";
import { HistoryChanges } from "./HistoryChanges.client";

const object = getMockHistory("OBJECT", HISTORY_IDS.OBJECT);
const collection = getMockHistory("COLLECTION", HISTORY_IDS.COLLECTION);

/** The changes of the first item with a change of this type. */
function argsOf({ items, assignments, names }: EntityHistory, type: string) {
  const item = items.find(({ changes }) =>
    changes.some((c) => c.type === type),
  );
  return { changes: item?.changes ?? [], assignments, names };
}

const meta = {
  title: "Entities/History/HistoryChanges",
  component: HistoryChanges,
  parameters: { nextjs: { appDirectory: true } },
  args: argsOf(object, "text"),
} satisfies Meta<typeof HistoryChanges>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Values look as their field shows them. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Storage solvent")).toBeVisible();
    await expect(canvas.getByText("Cyclohexane").tagName).toBe("DEL");
    await expect(canvas.getByText("Toluene")).toBeVisible();
  },
};

/** Entities have their names and link to their pages. */
export const Links: Story = {
  args: argsOf(object, "links"),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Parent added")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Cadmium oleate in ODE, 0.2 M" }),
    ).toHaveAttribute("href", "/object/20260110101500017-7017");
  },
};

export const Move: Story = { args: argsOf(object, "move") };

export const Comment: Story = { args: argsOf(collection, "comments") };

/** At most 20 links; of the others only the number. */
export const ManyLinks: Story = {
  args: argsOf(toEntityHistory(scriptHistory), "links"),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Datasets added")).toBeVisible();
    await expect(canvas.getByText(/, and 122 more$/)).toBeVisible();
  },
};

/**
 * A long text, a table, a property the type no longer has, and an object the
 * user cannot see.
 */
export const Unusual: Story = {
  args: argsOf(toEntityHistory(unusualHistory), "opaque"),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Table changed")).toBeVisible();
    await expect(canvas.getByText("FORMER_PROPERTY")).toBeVisible();
    await expect(canvas.getByText("20260203080000000-9999")).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

/** Of the registration, there is no value before. */
export const Registration: Story = {
  args: {
    ...argsOf({ ...object, items: object.items.slice(-1) }, "property"),
    onlyNew: true,
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("empty")).toBeNull();
    await expect(canvas.getByText("Registered in")).toBeVisible();
  },
};

/** On a phone, a value is below its label. */
export const Narrow: Story = {
  args: argsOf(toEntityHistory(unusualHistory), "opaque"),
  decorators: [
    (Story) => (
      <Box w={280} data-testid="container">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("container");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};
