import {
  AppShell,
  Paper,
  ScrollArea,
  Skeleton,
  Stack,
  Title,
} from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import {
  loadNavigationChildrenMock,
  navigationPathMock,
  navigationShortPathMock,
} from "../../lib/mocks/mockNavigation";

import { NavigationTree } from "./NavigationTree.client";

/**
 * Side navigation from the spaces down to the objects
 * ([#103](https://github.com/cckssr/NextLaBIS/issues/103)). Not connected to
 * [Shell/SideNav](?path=/docs/shell-sidenav--docs) yet; the page next to it
 * is a placeholder.
 */
const meta = {
  title: "Shell/NavigationTree",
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
          <AppShell.Section
            grow
            component={ScrollArea}
            type="auto"
            offsetScrollbars="present"
          >
            <Story />
          </AppShell.Section>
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
    // Collections first, and numbers in names in numeric order
    await canvas.findByRole("link", { name: "TK 9 Heat pump" });
    const names = within(notebook)
      .getAllByRole("link")
      .map((link) => link.textContent);
    await expect(names.indexOf("TK 9 Heat pump")).toBeLessThan(
      names.indexOf("TK 16 Air density and vapour pressure"),
    );
    await expect(names.indexOf("Safety briefing")).toBeGreaterThan(
      names.indexOf("TK 47 Radioactivity"),
    );
  },
};

/** Up to 12 entries are shown in full, without a filter. */
export const ShortLevel: Story = {
  args: { currentPath: navigationShortPathMock },
  play: async ({ canvas, userEvent }) => {
    const current = await canvas.findByRole("link", {
      name: "42c Manual measurement",
    });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(canvas.queryByRole("searchbox")).toBeNull();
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

/** The filter finds entries that are not shown yet. */
export const FilterLevel: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    const filter = await canvas.findByRole("searchbox", {
      name: /^Filter Batch 1/,
    });
    await userEvent.type(filter, "sample 33");
    await waitFor(() =>
      expect(
        canvas.getAllByRole("link", { name: /^QD sample 33/ }),
      ).toHaveLength(11),
    );
    await expect(filter).toHaveFocus();
    await expect(canvas.queryByRole("button", { name: /^Show/ })).toBeNull();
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

/** The list takes over the filter of the level. */
export const ShowAllFiltered: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      await canvas.findByRole("searchbox", { name: /^Filter Batch 1/ }),
      "annealed",
    );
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
