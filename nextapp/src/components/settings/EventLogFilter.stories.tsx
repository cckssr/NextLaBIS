import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { ALL_EVENTS } from "@/lib/events/eventLog";
import { EventLogFilter } from "./EventLogFilter.client";

const meta = {
  title: "Settings/EventLogFilter",
  component: EventLogFilter,
  args: {
    query: ALL_EVENTS,
    onChange: fn(),
    onLoadUsers: fn(async () => [{ value: "john.doe", label: "Dr. Doe" }]),
  },
} satisfies Meta<typeof EventLogFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing is sent until the range has both ends. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Days" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "3 March 2026" }),
    );
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "5 March 2026" }));
    await expect(args.onChange).toHaveBeenCalledWith({
      from: "2026-03-03",
      to: "2026-03-05",
    });
  },
};

/** The user is shown by the ID until the list has loaded. */
export const Chosen: Story = {
  args: {
    query: {
      ...ALL_EVENTS,
      text: "test",
      action: "DELETION",
      kind: "COLLECTION",
      user: "john.doe",
      from: "2026-02-01",
      to: "2026-02-28",
    },
  },
};

export const UsersNotLoaded: Story = {
  args: { onLoadUsers: fn(async () => Promise.reject(new Error("Offline"))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "User" }));
    await expect(
      await screen.findByText("The users could not be loaded"),
    ).toBeInTheDocument();
  },
};
