import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";

import {
  loadNavigationChildrenMock,
  navigationPathMock,
} from "@/lib/mocks/mockNavigation";
import type {
  LoadNavigationChildren,
  NavigationNode,
  NavigationSort,
} from "@/lib/navigation/model";

import {
  NavigationRows,
  type NavigationRowsProps,
} from "./NavigationRows.client";
import { useNavigationTree } from "./useNavigationTree";

type RowsArgs = Omit<NavigationRowsProps, "controller"> & {
  loadChildren: LoadNavigationChildren;
  currentPath: NavigationNode[];
};

const SPACES: NavigationNode[] = [];
const BY_NAME: NavigationSort = { by: "name", direction: "asc" };

function RowsOfTree({ loadChildren, currentPath, ...rows }: RowsArgs) {
  const controller = useNavigationTree({
    loadChildren,
    currentPath,
    sort: BY_NAME,
    rootPath: SPACES,
  });
  return <NavigationRows {...rows} controller={controller} />;
}

/**
 * The rows that [Shell/Navigation/NavigationTree](?path=/docs/shell-navigation-navigationtree--docs)
 * and [Shell/Navigation/NavigationList](?path=/docs/shell-navigation-navigationlist--docs) share.
 */
const meta = {
  title: "Shell/Navigation/NavigationRows",
  component: RowsOfTree,
  args: {
    "aria-label": "Spaces",
    loadChildren: loadNavigationChildrenMock,
    currentPath: [],
    onShowAll: fn(),
    onOpenPage: fn(),
  },
  argTypes: {
    loadChildren: { control: false },
    currentPath: { control: false },
  },
  decorators: [
    (Story) => (
      <Box w={284}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof RowsOfTree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Arrow keys move, open and close; Enter follows the row. */
export const Keyboard: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent }) => {
    const more = await canvas.findByRole("button", { name: "Show 20 more" });
    const row = more.closest<HTMLElement>("[role=treeitem]");
    canvas.getAllByRole("treeitem")[0].focus();
    for (let i = 0; i < 20 && document.activeElement !== row; i++) {
      await userEvent.keyboard("{ArrowDown}");
    }
    await expect(row).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(canvas.getAllByRole("link", { name: /^QD sample/ })).toHaveLength(
        31,
      ),
    );
    canvas
      .getByRole("link", { name: "QUANTUM_OPTICS" })
      .closest<HTMLElement>("[role=treeitem]")
      ?.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() =>
      expect(canvas.queryByRole("link", { name: /^QD sample/ })).toBeNull(),
    );
  },
};

/** "Show all" is reached with Tab and works with the space bar. */
export const ShowAllByKeyboard: Story = {
  args: { currentPath: navigationPathMock },
  play: async ({ canvas, userEvent, args }) => {
    const more = await canvas.findByRole("button", { name: "Show 20 more" });
    more.focus();
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: "Show all 340" }),
    ).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(args.onShowAll).toHaveBeenCalledWith(
      navigationPathMock.slice(0, 3),
      "",
    );
  },
};

export const EmptyLevel: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open METHODS" }),
    );
    await expect(await canvas.findByText("Empty")).toBeVisible();
  },
};

export const Loading: Story = {
  args: { loadChildren: () => new Promise(() => {}) },
};

/** One level fails; the rest of the tree keeps working. */
export const LoadingFails: Story = {
  args: { loadChildren: fn() },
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
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull());
  },
};

const longCode: NavigationNode = {
  ...navigationPathMock[0],
  code: "A_VERY_LONG_SPACE_CODE_WITHOUT_ANY_SPACES_".repeat(3),
};

export const LongCode: Story = {
  args: { loadChildren: async () => ({ nodes: [longCode], total: 1 }) },
};
