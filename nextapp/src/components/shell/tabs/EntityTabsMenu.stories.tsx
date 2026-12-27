import { Group } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import {
  navigationPathMock,
  navigationShortPathMock,
} from "@/lib/mocks/mockNavigation";
import { entityHref } from "@/lib/utils/entityHref";
import { EntityTabsMenu } from "./EntityTabsMenu.client";

const nodes = Object.fromEntries(
  [...navigationPathMock, ...navigationShortPathMock].map((node) => [
    entityHref(node.kind, node.permId),
    node,
  ]),
);
const hrefs = Object.keys(nodes);
const tabs = hrefs.map((href, index) => ({
  href,
  pinned: true,
  hasDraft: index === 1,
}));

const meta = {
  title: "Shell/Tabs/EntityTabsMenu",
  component: EntityTabsMenu,
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "420px" } },
  },
  args: {
    tabs,
    nodes,
    activeHref: null,
    onSelect: fn(),
    onCloseAll: fn(),
    onPin: fn(),
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <Group justify="flex-end">
        <Story />
      </Group>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "All open pages" }),
    );
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
  },
} satisfies Meta<typeof EntityTabsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The current page is bold; a dot marks unsaved changes. */
export const Default: Story = {
  args: { activeHref: hrefs[0] },
  play: async (context) => {
    await meta.play(context);
    // The longest shortcut stays within the menu.
    const menu = screen.getByRole("menu");
    await expect(menu.scrollWidth).toBeLessThanOrEqual(menu.clientWidth);
    for (const key of screen.getAllByText("→")) {
      await expect(key.getBoundingClientRect().right).toBeLessThanOrEqual(
        menu.getBoundingClientRect().right,
      );
    }
  },
};

/**
 * Takes the place of the tabs on small screens: shows their number, a dot for
 * unsaved changes, and in the menu what the current tab offers.
 */
export const WithCount: Story = {
  args: {
    withCount: true,
    activeHref: hrefs[0],
    tabs: tabs.map((tab, index) => ({ ...tab, pinned: index !== 0 })),
  },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: `Open pages: ${tabs.length}, unsaved changes`,
      }),
    );
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    await expect(
      screen.getByRole("menuitem", { name: "Close this page" }),
    ).toHaveAttribute("href", hrefs[1]);
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Keep this page open" }),
    );
    await expect(args.onPin).toHaveBeenCalledWith(hrefs[0]);
  },
};

/** On a page without a tab, e.g. the dashboard, *Close all* stays there. */
export const CloseAll: Story = {
  play: async (context) => {
    await meta.play(context);
    await context.userEvent.click(
      screen.getByRole("menuitem", { name: "Close all" }),
    );
    await expect(context.args.onCloseAll).toHaveBeenCalledOnce();
  },
};

/** The list scrolls; *Close all* stays in view. */
export const Many: Story = {
  args: {
    tabs: Array.from({ length: 30 }, (_, index) => ({
      href: entityHref("OBJECT", `20240115093015001-${5001 + index}`),
      pinned: true,
      hasDraft: false,
    })),
  },
  play: async (context) => {
    await meta.play(context);
    const { bottom } = screen
      .getByRole("menuitem", { name: "Close all" })
      .getBoundingClientRect();
    await expect(bottom).toBeLessThanOrEqual(window.innerHeight);
  },
};
