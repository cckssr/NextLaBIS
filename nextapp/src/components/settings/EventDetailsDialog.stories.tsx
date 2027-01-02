import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { mockEvents } from "@/lib/mocks/mockEvents";
import { EventDetailsDialog } from "./EventDetailsDialog.client";

const event = (code: string) =>
  mockEvents.find((found) => found.code === code) ?? null;

const meta = {
  title: "Settings/EventDetailsDialog",
  component: EventDetailsDialog,
  args: { event: event("EXP17"), opened: true, onClose: fn() },
} satisfies Meta<typeof EventDetailsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** openBIS keeps the values and links of a deleted object. */
export const DeletedObject: Story = {};

export const FrozenProject: Story = {
  args: { event: event("PROJECT_BETA") },
  play: async () => {
    await expect(await screen.findByRole("dialog")).toHaveTextContent(
      "collections, objects",
    );
  },
};

/** Of a space, openBIS keeps only the code; the user can be unknown. */
export const DeletedSpace: Story = { args: { event: event("SANDBOX") } };

export const LongValue: Story = {
  args: {
    event: {
      ...mockEvents[0],
      details: [{ label: "NOTES", value: "A long line of notes. ".repeat(80) }],
    },
  },
};
