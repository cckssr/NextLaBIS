import { AppShell, Paper, Skeleton, Stack, Title } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import {
  loadNavigationChildrenMock,
  navigationPathMock,
  navigationShortPathMock,
} from "@/lib/mocks/mockNavigation";
import type { NavigationNode } from "@/lib/navigation/model";

import { NavigationTree } from "./NavigationTree.client";

const [space, project, collection] = navigationShortPathMock;
const samePermIdPath: NavigationNode[] = [
  space,
  { ...project, code: "LAB_COURSE" },
  {
    ...collection,
    permId: project.permId,
    name: "Series 1",
    hasChildren: false,
  },
];

/**
 * Side navigation from the spaces down to the objects
 * ([#103](https://github.com/cckssr/NextLaBIS/issues/103)). In the app,
 * [Shell/Navigation/SideNav](?path=/docs/shell-navigation-sidenav--docs) connects it to the page; the
 * page next to it here is a placeholder.
 */
const meta = {
  title: "Shell/Navigation/NavigationTree",
  component: NavigationTree,
  args: {
    loadChildren: fn(loadNavigationChildrenMock),
  },
  argTypes: {
    loadChildren: { control: false },
    currentPath: { control: false },
  },
  parameters: {
    layout: "fullscreen",
    docs: { story: { inline: false, height: "700px" } },
  },
  decorators: [
    (Story) => (
      <AppShell
        padding="xl"
        header={{ height: 56 }}
        navbar={{ width: 300, breakpoint: "sm" }}
      >
        <AppShell.Header />
        <AppShell.Navbar p="xs">
          <Story />
        </AppShell.Navbar>
        <AppShell.Main>
          <Stack>
            <Title order={2}>Page</Title>
            {[1, 2, 3].map((key) => (
              <Paper key={key} withBorder p="md">
                <Skeleton h={90} animate={false} />
              </Paper>
            ))}
          </Stack>
        </AppShell.Main>
      </AppShell>
    ),
  ],
} satisfies Meta<typeof NavigationTree>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Lab notebook and inventory are separate trees. At the start only the spaces
 * are loaded; each level follows when it is opened.
 */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const notebook = await canvas.findByRole("tree", { name: "Lab Notebook" });
    const inventory = canvas.getByRole("tree", { name: "Inventory" });
    await expect(
      within(inventory).getByRole("link", { name: "MATERIALS" }),
    ).toBeVisible();
    await expect(args.loadChildren).toHaveBeenCalledOnce();
    await userEvent.click(
      within(notebook).getByRole("button", { name: "Open TEACHING" }),
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open BASIC_LAB_COURSE" }),
    );
    // Collections first
    await canvas.findByRole("link", { name: "TK 9 Heat pump" });
    const names = within(notebook)
      .getAllByRole("link")
      .map((link) => link.textContent);
    await expect(names.indexOf("Safety briefing")).toBeGreaterThan(
      names.indexOf("TK 47 Radioactivity"),
    );
  },
};

/**
 * On openBIS 20.10, a project and a collection can have the same permId. Only
 * the one that is open is the current page.
 */
export const SamePermIdOfTwoKinds: Story = {
  args: {
    currentPath: samePermIdPath,
    loadChildren: fn(async ({ parent }) => ({
      nodes: [
        parent === null
          ? samePermIdPath[0]
          : samePermIdPath[parent.kind === "SPACE" ? 1 : 2],
      ],
      total: 1,
    })),
  },
  play: async ({ canvas }) => {
    const collection = await canvas.findByRole("link", { name: "Series 1" });
    await expect(collection).toHaveAttribute("aria-current", "page");
    await expect(
      canvas.getByRole("link", { name: "LAB_COURSE" }),
    ).not.toHaveAttribute("aria-current");
  },
};

/** Up to 12 entries are shown in full. */
export const ShortLevel: Story = {
  args: { currentPath: navigationShortPathMock },
  play: async ({ canvas, userEvent }) => {
    const current = await canvas.findByRole("link", {
      name: "42c Manual measurement",
    });
    await expect(current).toHaveAttribute("aria-current", "page");
    // Objects can contain objects
    await userEvent.click(
      canvas.getByRole("button", { name: "Open 42c Manual measurement" }),
    );
    await canvas.findByRole("link", { name: "Raw fringe counts" });
  },
};

export const SortByName: Story = {
  args: { currentPath: navigationShortPathMock },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole("link", { name: "42a Setup" });
    await userEvent.click(canvas.getByRole("radio", { name: "Name" }));
    await waitFor(async () => {
      const names = canvas
        .getAllByRole("link")
        .map((link) => link.textContent ?? "")
        .filter((name) => name.startsWith("42"));
      await expect(names).toEqual([...names].sort());
    });
  },
};

/** The order applies to spaces, projects and collections as well. */
export const SortCollections: Story = {
  args: { currentPath: navigationShortPathMock },
  play: async ({ canvas, userEvent }) => {
    const expectOrder = (names: string[]) =>
      waitFor(async () => {
        const links = canvas.getAllByRole("link").map((a) => a.textContent);
        await expect(links.filter((name) => names.includes(name))).toEqual(
          names,
        );
      });
    const changed = [
      "TEACHING",
      "Michelson interferometer",
      "TK 47 Radioactivity",
      "QUANTUM_OPTICS",
    ];
    await canvas.findByRole("link", { name: changed[1] });
    await expectOrder(changed);
    await userEvent.click(canvas.getByRole("button", { name: /Newest first/ }));
    await expectOrder([changed[3], changed[0], changed[2], changed[1]]);
  },
};

/**
 * A level with 340 objects shows ten of them. The current page is added,
 * because it is not among them.
 */
export const LongLevel: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas }) => {
    await canvas.findByRole("button", { name: "Show all 340" });
    await expect(canvas.getByRole("link", { current: "page" })).toBeVisible();
    await expect(
      canvas.getAllByRole("link", { name: /^QD sample/ }),
    ).toHaveLength(11);
  },
};

/** A page further down is scrolled into view, also after filtering. */
export const CurrentPageInView: Story = {
  args: { currentPath: navigationPathMock },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    const isInView = async () => {
      const link = await canvas.findByRole("link", { current: "page" });
      const { top, bottom } = link.getBoundingClientRect();
      const title = canvas.getByRole("button", { name: "Go to Inventory" });
      return top > 0 && bottom <= title.getBoundingClientRect().top;
    };
    await waitFor(async () => expect(await isInView()).toBe(true));
    const filter = canvas.getByRole("searchbox");
    await userEvent.type(filter, "acetone");
    await waitFor(() =>
      expect(canvas.queryByRole("link", { current: "page" })).toBeNull(),
    );
    await userEvent.clear(filter);
    await waitFor(async () => expect(await isInView()).toBe(true));
  },
};

/** The level is short again after it was closed. */
export const ShowMore: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    const samples = () => canvas.getAllByRole("link", { name: /^QD sample/ });
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show 20 more" }),
    );
    await waitFor(() => expect(samples()).toHaveLength(31));
    const batch = /^(Open|Close) Batch 1/;
    await userEvent.click(canvas.getByRole("button", { name: batch }));
    await userEvent.click(canvas.getByRole("button", { name: batch }));
    await waitFor(() => expect(samples()).toHaveLength(11));
  },
};

/**
 * The inventory stays in view at the bottom while a long level is open. A
 * click on it scrolls there, and the lab notebook then waits at the top.
 */
export const InventoryInView: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show 20 more" }),
    );
    const samples = () => canvas.getAllByRole("link", { name: /^QD sample/ });
    await waitFor(() => expect(samples()).toHaveLength(31));
    const isInView = (element: HTMLElement) => {
      const { top, bottom } = element.getBoundingClientRect();
      return top >= 0 && bottom <= window.innerHeight;
    };
    const title = canvas.getByRole("button", { name: "Go to Inventory" });
    const methods = canvas.getByRole("link", { name: "METHODS" });
    await expect(isInView(title)).toBe(true);
    await expect(isInView(methods)).toBe(false);
    await userEvent.click(title);
    await waitFor(() => expect(isInView(methods)).toBe(true));
    await expect(isInView(canvas.getByRole("searchbox"))).toBe(true);
    await userEvent.click(
      canvas.getByRole("button", { name: "Go to Lab Notebook" }),
    );
    await waitFor(() => expect(isInView(samples()[0])).toBe(true));
  },
};

/** Matches of the filter are shown, also in a closed section. */
export const CloseSection: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Close Lab Notebook" }),
    );
    await expect(canvas.queryByRole("link", { name: "TEACHING" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "METHODS" })).toBeVisible();

    const filter = canvas.getByRole("searchbox");
    await userEvent.type(filter, "safety");
    await canvas.findByRole("link", { name: /briefing/ });
    await userEvent.clear(filter);
    await canvas.findByRole("button", { name: "Open Lab Notebook" });

    // The title opens the section as well
    await userEvent.click(
      canvas.getByRole("button", { name: "Go to Lab Notebook" }),
    );
    await canvas.findByRole("link", { name: "TEACHING" });
    await userEvent.click(
      canvas.getByRole("button", { name: "Close Inventory" }),
    );
    await expect(canvas.queryByRole("link", { name: "METHODS" })).toBeNull();
  },
};

/**
 * One filter for the whole tree, also for levels that were not open. Matches
 * stand below their parents; without the filter the tree is as before.
 */
export const Filter: Story = {
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole("link", { name: "TEACHING" });
    const filter = canvas.getByRole("searchbox", { name: "Filter navigation" });
    await userEvent.type(filter, "ace");
    await canvas.findByRole("link", { name: "Acetone" });
    // With its space, project and collection
    await expect(canvas.getAllByRole("link")).toHaveLength(4);
    await userEvent.clear(filter);
    await canvas.findByRole("link", { name: "TEACHING" });
    await expect(canvas.queryByRole("link", { name: "Acetone" })).toBeNull();
  },
};

/** A match opens with all its children. A match in the code shows the code. */
export const FilterByCode: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "course_exp_1");
    await canvas.findByRole("link", { name: /BASIC_LAB_COURSE_EXP_1/ });
    await userEvent.click(
      canvas.getByRole("button", { name: "Open Michelson interferometer" }),
    );
    await canvas.findByRole("link", { name: "42a Setup" });
  },
};

export const FilterLongLevel: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "sample");
    await canvas.findByRole("button", { name: "Show all 340" });
    // Ten matches and their three parents
    await expect(canvas.getAllByRole("link")).toHaveLength(13);
  },
};

export const FilterWithoutMatches: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "xyz");
    await expect(await canvas.findByText("Nothing found")).toBeVisible();
  },
};

/** The whole level opens next to the tree and closes with a chosen page. */
export const ShowAll: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    const showAll = await canvas.findByRole("button", { name: "Show all 340" });
    await userEvent.click(showAll);
    const list = within(await screen.findByRole("dialog"));
    await waitFor(() => expect(list.getByRole("searchbox")).toHaveFocus());
    await list.findByRole("button", { name: "Show 50 more" });
    await expect(canvas.getByRole("link", { name: "TEACHING" })).toBeVisible();
  },
};

/** Keyboard users continue where they opened the list. */
export const CloseList: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    const showAll = await canvas.findByRole("button", { name: "Show all 340" });
    await userEvent.click(showAll);
    const list = within(await screen.findByRole("dialog"));
    await userEvent.click(list.getByRole("button", { name: "Close list" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // Back at the row it was opened from
    await waitFor(() =>
      expect(document.activeElement).toContainElement(showAll),
    );
  },
};

/** The list takes over the filter. */
export const ShowAllFiltered: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "annealed");
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show all 85" }),
    );
    const list = within(await screen.findByRole("dialog"));
    await expect(list.getByRole("searchbox")).toHaveValue("annealed");
  },
};

/** The navigation covers the page, and the list covers the navigation. */
export const Mobile: Story = {
  ...ShowAll,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show all 340" }),
    );
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toBeVisible());
  },
};

/** Levels opened on the way stay open, until all are closed at once. */
export const CloseAllLevels: Story = {
  args: { currentPath: navigationShortPathMock },
  play: async ({ canvas, userEvent }) => {
    const closeAll = canvas.getByRole("button", { name: "Close all levels" });
    await canvas.findByRole("link", { current: "page" });
    await expect(closeAll).toBeDisabled();
    await userEvent.click(
      canvas.getByRole("button", { name: "Open QUANTUM_OPTICS" }),
    );
    await canvas.findByRole("link", { name: "QUANTUM_DOTS_2026" });
    await userEvent.click(closeAll);
    await waitFor(() =>
      expect(
        canvas.queryByRole("link", { name: "QUANTUM_DOTS_2026" }),
      ).toBeNull(),
    );
    // The way to the current page stays open.
    await expect(canvas.getByRole("link", { current: "page" })).toBeVisible();
  },
};

/** From the filter to the entries without the controls between them. */
export const FilterWithKeyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    const filter = canvas.getByRole("searchbox");
    await userEvent.type(filter, "toluene");
    await canvas.findByRole("link", { name: "Toluene" });
    await userEvent.keyboard("{ArrowDown}");
    await expect(document.activeElement).toHaveAttribute("role", "treeitem");
  },
};

/** The drawer closes with the navigation it belongs to. */
export const DrawerClosesWithTree: Story = {
  args: { currentPath: navigationPathMock },
  render: function Render(args) {
    const [isVisible, setIsVisible] = useState(true);
    return (
      <>
        <button type="button" onClick={() => setIsVisible(false)}>
          Close navigation
        </button>
        <NavigationTree {...args} isVisible={isVisible} />
      </>
    );
  },
  play: async ({ canvas }) => {
    (await canvas.findByRole("button", { name: "Show all 340" })).click();
    await screen.findByRole("dialog");
    // Not the pointer: the drawer covers the button in this story.
    canvas.getByText("Close navigation").click();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** Pages opened last stay above the tree, but make room for matches. */
export const RecentPages: Story = {
  args: {
    currentPath: navigationPathMock,
    recent: { nodes: navigationShortPathMock, count: 4 },
  },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole("region", { name: "Recently opened" });
    await userEvent.type(canvas.getByRole("searchbox"), "toluene");
    await waitFor(() => expect(canvas.queryByRole("region")).toBeNull());
  },
};
