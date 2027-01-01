import { AppShell } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor, within, mocked } from "storybook/test";

import { datasetOfObjectInCollection } from "@/lib/mocks/entityShapes/entityShapeCases";
import { shellRoutesMock } from "@/lib/mocks/mockShellRoutes";
import {
  getNavigationChildrenMock,
  getNavigationEntitiesMock,
  getNavigationPathMock,
} from "@/lib/navigation/mockProvider";
import { announceNavigationChange } from "@/lib/navigation/navigationChange";
import {
  readNavigationState,
  writeNavigationState,
} from "@/lib/navigation/navigationState";
import { entityHref, type EntityPageId } from "@/lib/utils/entityHref";

import { SideNav } from "./SideNav.client";

/**
 * The [tree](?path=/docs/shell-navigation-navigationtree--docs) with the data of the app.
 * It follows the page and remembers open levels and sort order. The decorator
 * uses the same navbar configuration as the application shell, expanded.
 */
const meta = {
  title: "Shell/Navigation/SideNav",
  component: SideNav,
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: { pathname: shellRoutesMock.dashboard },
    },
  },
  args: {
    loadChildren: async (query) => getNavigationChildrenMock(query),
    loadPath: async (kind, id) => getNavigationPathMock(kind, id),
    loadEntities: async (pages) => getNavigationEntitiesMock(pages),
    recentPages: [],
    onOpenPage: fn(),
  },
  argTypes: {
    loadChildren: { control: false },
    loadPath: { control: false },
    loadEntities: { control: false },
  },
  // Without what an earlier story stored.
  beforeEach: () =>
    writeNavigationState({
      sort: { by: "changed", direction: "desc" },
      expanded: {},
    }),
  decorators: [
    (Story) => (
      <AppShell padding="md" navbar={{ width: 300, breakpoint: "sm" }}>
        <AppShell.Navbar p="xs">
          <Story />
        </AppShell.Navbar>
      </AppShell>
    ),
  ],
} satisfies Meta<typeof SideNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On a page without an entity, nothing is marked. */
export const Default: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(await canvas.findByRole("link", { name: "LAB" }));
    await expect(args.onOpenPage).toHaveBeenCalledOnce();
  },
};

export const ObjectPage: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.object } },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { current: "page" }),
    ).toBeVisible();
  },
};

/** The tree loads again by itself, e.g. after the page deleted an entity. */
export const AfterChange: Story = {
  args: {
    loadChildren: fn(async (query) => getNavigationChildrenMock(query)),
  },
  play: async ({ canvas, args }) => {
    await expect(
      await canvas.findByRole("link", { name: "SPACE_ONE" }),
    ).toBeVisible();
    mocked(args.loadChildren).mockResolvedValue({ nodes: [], total: 0 });
    announceNavigationChange();
    await waitFor(() =>
      expect(canvas.queryByRole("link", { name: "SPACE_ONE" })).toBeNull(),
    );
  },
};

/** Datasets are not in the tree: their object or collection is marked weakly. */
export const DatasetPage: Story = {
  parameters: {
    nextjs: {
      navigation: {
        pathname: entityHref("DATASET", datasetOfObjectInCollection.permId),
      },
    },
  },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas
          .getAllByRole("link")
          .filter((link) => link.getAttribute("aria-current") === "true"),
      ).toHaveLength(1),
    );
  },
};

/** Starts with the levels and the sort order of the last visit. */
export const Remembered: Story = {
  beforeEach: () =>
    writeNavigationState({
      sort: { by: "name", direction: "desc" },
      expanded: { "#INVENTORY": false },
    }),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("radio", { name: "Name" })).toBeChecked();
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open Inventory" }),
    );
    await expect(readNavigationState()).toEqual({
      sort: { by: "name", direction: "desc" },
      expanded: { "#INVENTORY": true },
    });
  },
};

const RECENT_PAGES: EntityPageId[] = [
  { kind: "DATASET", id: datasetOfObjectInCollection.permId },
  { kind: "OBJECT", id: "deleted" },
  { kind: "SPACE", id: "LAB" },
];

/** The pages opened last. One that does not exist any more is left out. */
export const RecentPages: Story = {
  args: { recentPages: RECENT_PAGES },
  play: async ({ canvas }) => {
    const recent = within(
      await canvas.findByRole("region", { name: "Recently opened" }),
    );
    await waitFor(() => expect(recent.getAllByRole("link")).toHaveLength(2));
  },
};

/** Without the place of the page, the tree still works. */
export const PathNotLoaded: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.object } },
  },
  args: { loadPath: () => Promise.reject(new Error("Not reachable")) },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("link", { name: "LAB" }),
    ).toBeVisible();
  },
};

/** Below the "sm" breakpoint the navbar spans the full width. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
