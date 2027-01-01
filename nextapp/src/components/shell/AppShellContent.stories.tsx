import { Box, Paper, Stack, Text, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor, within } from "storybook/test";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { qd_batch_001_objects } from "@/lib/mocks/mockCollectionObjects";
import { mockOperatorLinks } from "@/lib/mocks/mockOperatorLinks";
import { shellRoutesMock } from "@/lib/mocks/mockShellRoutes";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import {
  getNavigationChildrenMock,
  getNavigationEntitiesMock,
  getNavigationPathMock,
} from "@/lib/navigation/mockProvider";

import { writeEntityTabs } from "@/lib/navigation/entityTabs";
import { NAVIGATION_WIDTH } from "@/lib/navigation/navigationState";
import { clearRecentSearches } from "@/lib/search/recentSearches";
import { searchEntitiesMock } from "@/lib/search/mockProvider";
import { toPlainText } from "@/lib/richText/richTextValue";

import AppShellContent from "./AppShellContent.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";

const { space } = mockSpaceContents[0];

/** Placeholder page rendered inside the shell's main area. */
function PageContent({ sections = 1 }: { sections?: number }) {
  return (
    <Stack>
      <Title order={2}>{space.code}</Title>
      {Array.from({ length: sections }, (_, i) => (
        <Paper key={i} withBorder p="md">
          <Text>{toPlainText(space.description ?? "")}</Text>
        </Paper>
      ))}
    </Stack>
  );
}

const meta = {
  title: "Shell/AppShellContent",
  component: AppShellContent,
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: { pathname: shellRoutesMock.dashboard },
    },
  },
  args: {
    title: "NextLaBIS",
    navigation: {
      loadChildren: async (query) => getNavigationChildrenMock(query),
      loadPath: async (kind, id) => getNavigationPathMock(kind, id),
      loadEntities: async (pages) => getNavigationEntitiesMock(pages),
    },
    onSearch: async (text) => searchEntitiesMock(text),
    children: <PageContent />,
  },
  // Stories share the storage of the browser tab.
  beforeEach: () => {
    writeEntityTabs([]);
    clearRecentSearches(undefined);
  },
} satisfies Meta<typeof AppShellContent>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the side navigation by clicking the burger in the top bar. */
const openNavigation: Story["play"] = async ({ canvas, userEvent }) => {
  const burger = canvas.getByRole("button", { name: "Toggle navigation" });
  await userEvent.click(burger);
  await expect(burger).toHaveAttribute("aria-expanded", "true");
};

/**
 * Story for a route: asserts that the named top nav entry, and no other one,
 * is marked as the current page (#598).
 */
function route(pathname: string, activeLabel: string | null): Story {
  return {
    parameters: { nextjs: { navigation: { pathname } } },
    play: async ({ canvas }) => {
      const labels = ["Dashboard", "Create", "Settings"];
      for (const name of labels) {
        // The settings open from a menu.
        const role = name === "Settings" ? "button" : "link";
        const link = canvas.getByRole(role, { name });
        if (name === activeLabel) {
          await expect(link).toHaveAttribute("aria-current", "page");
        } else {
          await expect(link).not.toHaveAttribute("aria-current");
        }
      }
    },
  };
}

/** Dashboard route: navigation collapsed. */
export const Default: Story = route(shellRoutesMock.dashboard, "Dashboard");

/** A page without content. */
export const EmptyContent: Story = {
  args: { children: null },
};

/** What an operator adds to every page: a notice above it and links below. */
export const WithOperatorInfo: Story = {
  args: {
    notice: "Maintenance on Friday from 18:00 to 20:00.",
    links: mockOperatorLinks,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("note", { name: "Notice" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Imprint" })).toBeVisible();
  },
};

export const CreateRoute: Story = route("/create", "Create");

export const SettingsRoute: Story = route("/settings", "Settings");

/** Entity pages have no nav button of their own: none is active. */
export const SpaceRoute: Story = route(shellRoutesMock.space, null);

/** The button and Ctrl+K open the search, also while typing somewhere else. */
export const Search: Story = {
  args: { children: <input aria-label="Field on the page" /> },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Search" });
    await userEvent.click(button);
    const field = await screen.findByRole("searchbox", { name: "Search" });
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(button).toHaveFocus());

    await userEvent.click(canvas.getByLabelText("Field on the page"));
    await userEvent.keyboard("{Control>}k{/Control}");
    await userEvent.type(
      await screen.findByRole("searchbox", { name: "Search" }),
      "QD_B1_001",
    );
    const [first] = await screen.findAllByRole("link", { name: /QD_B1_001/ });
    await expect(first).toHaveAttribute("href", shellRoutesMock.object);
  },
};

/** The menu button opens the tree, with the entity of the page marked. */
export const NavigationOpen: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.object } },
  },
  play: async (context) => {
    await openNavigation(context);
    await expect(
      await context.canvas.findByRole("link", { current: "page" }),
    ).toBeVisible();
  },
};

/** The server knows from a cookie that the navigation was open. */
export const NavigationOpenAtStart: Story = {
  args: { navigation: { ...meta.args.navigation, defaultOpen: true } },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("searchbox", { name: "Filter navigation" }),
    ).toBeVisible();
  },
};

/** The width of the last visit; the edge can be dragged or moved with keys. */
export const NavigationResized: Story = {
  args: {
    navigation: {
      ...meta.args.navigation,
      defaultOpen: true,
      defaultWidth: 420,
    },
  },
  play: async ({ canvas, userEvent }) => {
    const width = () =>
      canvas
        .getByRole("navigation", { name: "Side navigation" })
        .getBoundingClientRect().width;
    await expect(width()).toBe(420);
    canvas.getByRole("separator", { name: "Resize side navigation" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(width()).toBe(430));
  },
};

/** At its narrowest, nothing in the filter and the sort control is cut off. */
export const NavigationNarrowest: Story = {
  args: {
    navigation: {
      ...meta.args.navigation,
      defaultOpen: true,
      defaultWidth: NAVIGATION_WIDTH.min,
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole("radio", { name: "Changed" });
    const labels = canvasElement.querySelectorAll<HTMLElement>(
      ".mantine-SegmentedControl-label",
    );
    await expect(labels).toHaveLength(3);
    const range = document.createRange();
    for (const label of labels) {
      range.selectNodeContents(label);
      // At least 8px on each side of the text
      await expect(
        label.clientWidth - range.getBoundingClientRect().width,
      ).toBeGreaterThanOrEqual(16);
    }
  },
};

/** The page moves only as far as the navigation needs the space. */
export const PageBesideNavigation: Story = {
  args: { navigation: { ...meta.args.navigation, defaultOpen: true } },
  play: async ({ canvas }) => {
    const navigation = canvas.getByRole("navigation", {
      name: "Side navigation",
    });
    const page = canvas.getByRole("heading", { name: space.code });
    const { right } = navigation.getBoundingClientRect();
    const { left } = page.getBoundingClientRect();
    const centered = (window.innerWidth - 1168) / 2;
    // The scrollbar can take a few pixels.
    await expect(Math.abs(left - Math.max(right + 16, centered))).toBeLessThan(
      10,
    );
  },
};

/**
 * A short page leaves room for the scrollbar without showing it. Checks the
 * style, because the browser of the tests hides all scrollbars.
 */
export const RoomForScrollbar: Story = {
  play: async ({ canvas, userEvent }) => {
    const root = getComputedStyle(document.documentElement);
    await expect(root.overflowY).toBe("scroll");
    await expect(root.scrollbarColor).toBe("rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)");
    await expect(getComputedStyle(document.body).scrollbarColor).toBe("auto");

    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await screen.findByRole("searchbox", { name: "Search" });
    await waitFor(() => expect(root.overflowY).not.toBe("scroll"));

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(root.overflowY).toBe("scroll"));
  },
};

/** The scrollbar is visible as soon as there is something to scroll. */
export const ScrollbarOnLongPage: Story = {
  args: { children: <PageContent sections={30} /> },
  play: async () => {
    const root = getComputedStyle(document.documentElement);
    await waitFor(() => expect(root.scrollbarColor).toBe("auto"));
  },
};

/** Closed, its links can neither get the focus nor be read out. */
export const NavigationClosedAgain: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    await openNavigation(context);
    await canvas.findByRole("link", { name: "LAB" });
    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle navigation" }),
    );
    await waitFor(() =>
      expect(canvas.queryByRole("link", { name: "LAB" })).toBeNull(),
    );
  },
};

const object = qd_batch_001_objects[0];

/**
 * Entity page in the shell: the page renders its breadcrumb trail as the first
 * element of the main area (#597), below the fixed header.
 */
export const EntityPage: Story = {
  parameters: {
    nextjs: { navigation: { pathname: shellRoutesMock.object } },
  },
  args: {
    children: (
      <Stack>
        <Breadcrumbs crumbs={getBreadcrumbsMock("OBJECT", object.permId)} />
        <Title order={2}>{object.code}</Title>
        <Paper withBorder p="md">
          <Text>{object.identifier}</Text>
        </Paper>
      </Stack>
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail).toBeVisible();
    const header = canvasElement.querySelector("header");
    if (!header) throw new Error("AppShell header not found");
    await expect(trail.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      header.getBoundingClientRect().bottom,
    );
  },
};

const openTabs = [
  { href: shellRoutesMock.collection, pinned: true, hasDraft: false },
  { href: shellRoutesMock.object, pinned: true, hasDraft: true },
];

/** The page that opens gets a tab after those that are pinned. */
export const OpenPages: Story = {
  parameters: { nextjs: { navigation: { pathname: shellRoutesMock.space } } },
  beforeEach: () => writeEntityTabs(openTabs),
  play: async ({ canvas }) => {
    const tabs = within(canvas.getByRole("navigation", { name: "Open pages" }));
    await expect(tabs.getAllByRole("listitem")).toHaveLength(3);
    await expect(tabs.getByRole("link", { current: "page" })).toHaveAttribute(
      "href",
      shellRoutesMock.space,
    );
    await expect(
      await tabs.findByRole("button", { name: /^Keep .* open$/ }),
    ).toBeVisible();
  },
};

/** A `custom.css` colours the header, and the row of open pages separately. */
export const BrandedHeader: Story = {
  ...OpenPages,
  decorators: [
    (Story) => (
      <Box __vars={{ "--app-header-background": "rgb(0, 128, 128)" }}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const background = (element: Element) =>
      getComputedStyle(element).backgroundColor;
    await expect(background(canvas.getByRole("banner"))).toBe(
      "rgb(0, 128, 128)",
    );
    await expect(
      background(canvas.getByRole("navigation", { name: "Open pages" })),
    ).toBe(background(document.body));
  },
};

/** Keyboard users get past the navigation and the tabs in one step. */
export const SkipToContent: Story = {
  ...OpenPages,
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const link = canvas.getByRole("link", { name: "Skip to content" });
    await expect(link).toHaveFocus();
    await waitFor(() =>
      expect(link.getBoundingClientRect().top).toBeGreaterThanOrEqual(0),
    );
    await expect(link.getAttribute("href")).toBe(
      `#${canvas.getByRole("main").id}`,
    );
  },
};

/** Closing asks nothing: unsaved changes are kept, and the tab can come back. */
export const CloseTabWithChanges: Story = {
  ...OpenPages,
  play: async ({ canvas, userEvent }) => {
    const tabs = within(canvas.getByRole("navigation", { name: "Open pages" }));
    const count = () => tabs.getAllByRole("listitem").length;
    const changed = await tabs.findByRole("link", { name: /unsaved changes$/ });
    const tab = changed.closest("li");
    if (!tab) throw new Error("Tab not found");
    await userEvent.click(within(tab).getByRole("button", { name: /^Close/ }));
    await expect(count()).toBe(2);
    // Only the link: the one of Storybook does not call `onNavigate`.
    await expect(
      await screen.findByRole("link", { name: "Reopen" }),
    ).toHaveAttribute("href", shellRoutesMock.object);
  },
};

/**
 * On a page without a tab. With unsaved changes the message stays until the
 * user closes it.
 */
export const CloseAllTabs: Story = {
  beforeEach: () => writeEntityTabs(openTabs),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "All open pages" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Close all" }),
    );
    await expect(
      canvas.queryByRole("navigation", { name: "Open pages" }),
    ).toBeNull();
    const message = await screen.findByText(
      "2 tabs closed. Unsaved changes in 1 of them are kept in this browser.",
    );
    await waitFor(() => expect(message).toBeVisible());
    await userEvent.click(screen.getByRole("button", { name: "Reopen" }));
    await expect(
      within(
        canvas.getByRole("navigation", { name: "Open pages" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(2);
  },
};

/** Content taller than the viewport scrolls below the fixed header. */
export const LongContent: Story = {
  args: {
    children: <PageContent sections={20} />,
  },
};

/** The header does not cover what gets the focus on the way back up. */
export const FocusBelowHeader: Story = {
  args: {
    children: Array.from({ length: 60 }, (_, i) => (
      <Text key={i}>
        <a href={`#${i}`}>Link {i}</a>
      </Text>
    )),
  },
  play: async ({ canvas, canvasElement }) => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const link = canvas.getByRole("link", { name: "Link 5" });
    link.focus();
    const header = canvasElement.querySelector("header");
    if (!header) throw new Error("AppShell header not found");
    await waitFor(() =>
      expect(link.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        header.getBoundingClientRect().bottom,
      ),
    );
  },
};

/**
 * On phones the header stays one row high: the open pages are in a menu, with
 * the actions of the current tab.
 */
export const MobileOpenPages: Story = {
  ...OpenPages,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(
      canvas.queryByRole("navigation", { name: "Open pages" }),
    ).toBeNull();
    await expect(
      canvasElement.querySelector("header")?.getBoundingClientRect().height,
    ).toBe(60);
    const openMenu = async (count: number) => {
      await userEvent.click(
        canvas.getByRole("button", {
          name: `Open pages: ${count}, unsaved changes`,
        }),
      );
      await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    };
    await openMenu(3);
    // The current page is a preview until it is kept.
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Keep this page open" }),
    );
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await openMenu(3);
    await expect(
      screen.queryByRole("menuitem", { name: "Keep this page open" }),
    ).toBeNull();
    // Only the link: the one of Storybook does not call `onNavigate`.
    await expect(
      screen.getByRole("menuitem", { name: "Close this page" }),
    ).toHaveAttribute("href", shellRoutesMock.object);
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/**
 * On mobile the opened navigation covers the full width. The page behind it
 * cannot get the focus.
 */
export const MobileNavigationOpen: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async (context) => {
    const { canvasElement } = context;
    const main = canvasElement.querySelector("main");
    await expect(main).not.toHaveAttribute("inert");
    await openNavigation(context);
    await expect(main).toHaveAttribute("inert");
  },
};

/** It would hide the page that was chosen, so it closes. */
export const MobileClosesOnSelection: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async (context) => {
    const { canvas, userEvent } = context;
    await openNavigation(context);
    await userEvent.click(await canvas.findByRole("link", { name: "LAB" }));
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "Toggle navigation" }),
      ).toHaveAttribute("aria-expanded", "false"),
    );
  },
};
