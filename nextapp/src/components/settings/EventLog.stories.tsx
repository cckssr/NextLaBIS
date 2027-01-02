import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor } from "storybook/test";

import { ALL_EVENTS } from "@/lib/events/eventLog";
import { mockEvents } from "@/lib/mocks/mockEvents";
import { EventLog } from "./EventLog.client";

const log = { query: ALL_EVENTS, events: mockEvents, total: mockEvents.length };

const meta = {
  title: "Settings/EventLog",
  component: EventLog,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    log,
    onLoadUsers: fn(async () => [
      { value: "jane.doe", label: "Prof. Doe" },
      { value: "john.doe", label: "Dr. Doe" },
    ]),
  },
} satisfies Meta<typeof EventLog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The newest event is the first; its code opens all that is known about it. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("9 events")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "EXP17" }));
    const dialog = await screen.findByRole("dialog", { name: "Object EXP17" });
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(dialog).toHaveTextContent("Annealing at 450 °C");
  },
};

/** Each filter and the order go into the address, and the server finds the events. */
export const Filters: Story = {
  play: async ({ canvas, userEvent }) => {
    const { replace } = getRouter();
    await userEvent.click(canvas.getByRole("combobox", { name: "Event" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Frozen" }),
    );
    await expect(replace).toHaveBeenLastCalledWith(
      "/settings/log?event=FREEZING",
      { scroll: false },
    );
    await userEvent.click(canvas.getByRole("combobox", { name: "User" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Dr. Doe" }),
    );
    await expect(replace).toHaveBeenLastCalledWith(
      "/settings/log?user=john.doe",
      { scroll: false },
    );
    await userEvent.type(
      canvas.getByRole("searchbox", { name: "Filter" }),
      "twice",
    );
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith("/settings/log?q=twice", {
        scroll: false,
      }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Date" }));
    await expect(replace).toHaveBeenLastCalledWith(
      "/settings/log?sort=oldest",
      { scroll: false },
    );
  },
};

/** The filters as the address has them. */
export const Filtered: Story = {
  args: {
    log: {
      query: {
        ...ALL_EVENTS,
        action: "DELETION",
        kind: "OBJECT",
        user: "john.doe",
        from: "2026-02-01",
        to: "2026-02-28",
      },
      events: mockEvents.slice(0, 1),
      total: 1,
    },
  },
};

export const SeveralPages: Story = {
  args: { log: { ...log, total: 2526 } },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("1–50 of 2526")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(getRouter().replace).toHaveBeenLastCalledWith(
      "/settings/log?page=2",
      { scroll: true },
    );
  },
};

export const NothingFound: Story = {
  args: {
    log: { query: { ...ALL_EVENTS, text: "xyz" }, events: [], total: 0 },
  },
};

export const Empty: Story = {
  args: { log: { query: ALL_EVENTS, events: [], total: 0 } },
};

/** openBIS refuses the log to everyone else. */
export const WithoutRights: Story = { args: { log: null } };
