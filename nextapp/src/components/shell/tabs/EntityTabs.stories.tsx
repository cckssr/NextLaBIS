import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";

import {
  navigationPathMock,
  navigationShortPathMock,
} from "@/lib/mocks/mockNavigation";
import type { EntityTab } from "@/lib/navigation/entityTabs";
import { navigationLabel } from "@/lib/navigation/model";
import { entityHref } from "@/lib/utils/entityHref";
import { EntityTabs } from "./EntityTabs.client";

const nodes = Object.fromEntries(
  [...navigationPathMock, ...navigationShortPathMock].map((node) => [
    entityHref(node.kind, node.permId),
    node,
  ]),
);
const hrefs = Object.keys(nodes);

const tabOf = (href: string, more: Partial<EntityTab> = {}): EntityTab => ({
  href,
  pinned: true,
  hasDraft: false,
  ...more,
});
const labelOf = (href: string) => navigationLabel(nodes[href]);

/** Second row of [Shell/Header/TopNav](?path=/docs/shell-header-topnav--docs). */
const meta = {
  title: "Shell/Tabs/EntityTabs",
  component: EntityTabs,
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true } },
  args: {
    tabs: [
      tabOf(hrefs[0]),
      tabOf(hrefs[1], { hasDraft: true }),
      tabOf(hrefs[2], { pinned: false }),
    ],
    nodes,
    activeHref: hrefs[0],
    onSelect: fn(),
    onPin: fn(),
    onMove: fn(),
    onClose: fn(),
    onCloseAll: fn(),
  },
} satisfies Meta<typeof EntityTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The current page, one with unsaved changes, and a preview in italics. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("link", { current: "page" })).toHaveAttribute(
      "href",
      hrefs[0],
    );
    await expect(
      canvas.getByRole("link", { name: /unsaved changes$/ }),
    ).toHaveAttribute("href", hrefs[1]);
    await userEvent.click(
      canvas.getByRole("button", { name: `Close ${labelOf(hrefs[1])}` }),
    );
    await expect(args.onClose).toHaveBeenCalledWith(args.tabs[1]);
  },
};

/** The next page replaces a preview, unless the pin keeps it. */
export const Preview: Story = {
  args: {
    tabs: [tabOf(hrefs[2], { pinned: false })],
    activeHref: hrefs[2],
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Keep ${labelOf(hrefs[2])} open` }),
    );
    await expect(args.onPin).toHaveBeenCalledWith(hrefs[2]);
  },
};

/**
 * The pin and the closed tab disappear; the focus stays in the row, so that
 * keyboard users do not start over at the top of the page.
 */
export const KeepsFocus: Story = {
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("button", { name: /^Keep .* open$/ }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(
      canvas.getByRole("link", { name: labelOf(hrefs[2]) }),
    ).toHaveFocus();
    canvas.getByRole("button", { name: `Close ${labelOf(hrefs[1])}` }).focus();
    await userEvent.keyboard("{Enter}");
    // The tab that takes its place.
    await expect(
      canvas.getByRole("link", { name: labelOf(hrefs[2]) }),
    ).toHaveFocus();
  },
};

/** Ctrl+Alt+Shift+arrow moves the current tab, and keeps it open. */
export const MoveWithKeys: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.keyboard(
      "{Control>}{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}{/Control}",
    );
    await expect(args.onMove).toHaveBeenCalledWith(hrefs[0], 1);
    await expect(args.onPin).toHaveBeenCalledWith(hrefs[0]);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Tab moved to position 2 of 3",
    );
  },
};

/** Ctrl+Alt+arrow opens the next tab; before the first comes the last. */
export const SwitchWithKeys: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard("{Control>}{Alt>}{ArrowLeft}{/Alt}{/Control}");
    await expect(
      canvas.getByRole("link", { name: labelOf(hrefs[2]) }),
    ).toHaveFocus();
  },
};

/** Closing the current page leads to the next one. */
export const CloseCurrent: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: `Close ${labelOf(hrefs[0])}` }),
    ).toHaveAttribute("href", hrefs[1]);
  },
};

/** E.g. on the dashboard: the tabs stay, none is the current page. */
export const NoCurrentPage: Story = { args: { activeHref: null } };

/** Names are loaded in the browser. */
export const Loading: Story = { args: { nodes: {} } };

/** Not readable any more, or not loaded: the tab shows the id. */
export const Unknown: Story = {
  args: { nodes: Object.fromEntries(hrefs.map((href) => [href, null])) },
};

/** Long names end with "…". The current tab is scrolled into view. */
export const Many: Story = {
  args: {
    tabs: hrefs.map((href) => tabOf(href)),
    activeHref: hrefs[hrefs.length - 1],
  },
  play: async ({ canvas }) => {
    const current = canvas.getByRole("link", { current: "page" });
    await waitFor(() =>
      expect(current.getBoundingClientRect().right).toBeLessThanOrEqual(
        window.innerWidth,
      ),
    );
  },
};

export const Mobile: Story = {
  ...Many,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
