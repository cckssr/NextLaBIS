import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";

import {
  loadNavigationChildrenMock,
  navigationPathMock,
  navigationShortPathMock,
} from "../../lib/mocks/mockNavigation";
import type {
  LoadNavigationChildren,
  NavigationNode,
} from "../../lib/navigation/model";

import { NavigationTree } from "./NavigationTree.client";

/**
 * Side navigation from the spaces down to the objects
 * ([#103](https://github.com/cckssr/NextLaBIS/issues/103)). Not connected to
 * [Shell/SideNav](?path=/docs/shell-sidenav--docs) yet.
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
  // Width of the side navigation without its padding
  decorators: [
    (Story) => (
      <Box w={284}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NavigationTree>;

export default meta;
type Story = StoryObj<typeof meta>;

/** At the start only the spaces are loaded; each level follows when opened. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await canvas.findByRole("link", { name: "TEACHING" });
    await expect(args.loadChildren).toHaveBeenCalledOnce();
    await userEvent.click(
      canvas.getByRole("button", { name: "Open TEACHING" }),
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open BASIC_LAB_COURSE" }),
    );
    // Collections first, and numbers in names in numeric order
    await canvas.findByRole("link", { name: "TK 9 Heat pump" });
    const names = canvas.getAllByRole("link").map((link) => link.textContent);
    await expect(names.indexOf("TK 9 Heat pump")).toBeLessThan(
      names.indexOf("TK 16 Air density and vapour pressure"),
    );
    await expect(names.indexOf("Safety briefing")).toBeGreaterThan(
      names.indexOf("TK 47 Radioactivity"),
    );
  },
};

/** Up to 12 entries are shown in full. Long names take two lines. */
export const ShortList: Story = {
  args: { currentPath: navigationShortPathMock },
  play: async ({ canvas, userEvent }) => {
    const current = await canvas.findByRole("link", {
      name: "42c Manual measurement",
    });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(
      canvas.queryByRole("button", { name: /^Show all/ }),
    ).toBeNull();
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
export const LongList: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas }) => {
    await canvas.findByRole("button", { name: "Show all 340" });
    await expect(canvas.getByRole("link", { current: "page" })).toBeVisible();
    await expect(
      canvas.getAllByRole("link", { name: /^QD sample/ }),
    ).toHaveLength(11);
  },
};

/** "Show all" replaces the tree with the full list. */
export const FullList: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show all 340" }),
    );
    await expect(
      canvas.getByRole("searchbox", { name: /^Filter Batch 1/ }),
    ).toHaveFocus();
    await canvas.findByRole("button", { name: "Load more (290 left)" });
  },
};

export const FilterFullList: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show all 340" }),
    );
    const filter = canvas.getByRole("searchbox");
    await userEvent.type(filter, "sample 33");
    await waitFor(() =>
      expect(canvas.getAllByRole("link", { name: /^QD sample/ })).toHaveLength(
        11,
      ),
    );
    await userEvent.type(filter, "x");
    await expect(await canvas.findByText("Nothing found")).toBeVisible();
  },
};

/** Loading more keeps the entries; going back keeps the open levels. */
export const LoadMoreAndGoBack: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show all 340" }),
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Load more (290 left)" }),
    );
    await canvas.findByRole("button", { name: "Load more (240 left)" });
    await userEvent.click(
      canvas.getByRole("button", { name: "Back to the tree" }),
    );
    await canvas.findByRole("button", { name: "Show all 340" });
    await expect(canvas.getByRole("link", { name: "TEACHING" })).toBeVisible();
  },
};

/** Arrow keys move, open and close; Enter follows the row. */
export const Keyboard: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    const showAll = await canvas.findByRole("button", { name: "Show all 340" });
    const row = showAll.closest<HTMLElement>("[role=treeitem]");
    canvas.getAllByRole("treeitem")[0].focus();
    for (let i = 0; i < 40 && document.activeElement !== row; i++) {
      await userEvent.keyboard("{ArrowDown}");
    }
    await expect(row).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("searchbox")).toHaveFocus();
  },
};

export const EmptyLevel: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open MATERIALS" }),
    );
    await expect(await canvas.findByText("Empty")).toBeVisible();
  },
};

export const Loading: Story = {
  args: { loadChildren: fn(() => new Promise<never>(() => {})) },
};

/** One level fails; the rest of the tree keeps working. */
export const LoadingFails: Story = {
  args: {
    loadChildren: fn(loadNavigationChildrenMock),
  },
  beforeEach: ({ args }) => {
    let failed = false;
    const load: LoadNavigationChildren = async (query) => {
      if (query.parent?.permId === "TEACHING" && !failed) {
        failed = true;
        throw new Error("offline");
      }
      return loadNavigationChildrenMock(query);
    };
    (args.loadChildren as ReturnType<typeof fn>).mockImplementation(load);
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open TEACHING" }),
    );
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Retry" }));
    await canvas.findByRole("link", { name: "BASIC_LAB_COURSE" });
  },
};

const longCode: NavigationNode = {
  ...navigationPathMock[0],
  code: "A_VERY_LONG_SPACE_CODE_WITHOUT_ANY_SPACES_".repeat(3),
};

export const LongCode: Story = {
  args: {
    loadChildren: fn(async () => ({ nodes: [longCode], total: 1 })),
  },
};
