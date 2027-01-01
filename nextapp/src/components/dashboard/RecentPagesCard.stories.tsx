import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import { shellRoutesMock } from "@/lib/mocks/mockShellRoutes";
import { getNavigationEntitiesMock } from "@/lib/navigation/mockProvider";
import { rememberPage } from "@/lib/navigation/recentPages";
import { parseEntityHref } from "@/lib/utils/entityHref";
import { RecentPagesCard } from "./RecentPagesCard.client";

const { space, project, collection, object, dataset } = shellRoutesMock;

const meta = {
  title: "Dashboard/RecentPagesCard",
  component: RecentPagesCard,
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: shellRoutesMock.dashboard },
    },
  },
  args: { loadEntities: async (pages) => getNavigationEntitiesMock(pages) },
  // Stories share the storage of the browser tab.
  beforeEach: () => {
    localStorage.clear();
    for (const href of [dataset, space, project, collection, object])
      rememberPage(parseEntityHref(href));
    return () => localStorage.clear();
  },
} satisfies Meta<typeof RecentPagesCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The last opened first. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const links = await canvas.findAllByRole("link");
    await expect(links).toHaveLength(5);
    await expect(links[0]).toHaveAttribute("href", object);
  },
};

export const Loading: Story = {
  args: { loadEntities: () => new Promise(() => {}) },
};

/** Nothing was opened in this browser yet: there is no card. */
export const Empty: Story = {
  beforeEach: () => localStorage.clear(),
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole("heading")).toBeNull());
  },
};
