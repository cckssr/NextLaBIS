import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { qdCharCollections } from "@/lib/mocks/mockCollection";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { EntityActionMenu } from "./EntityActionMenu.client";

const done = async (): Promise<EntityActionResult> => ({ ok: true });
const { permId, collection, code, tags = [] } = objectDetailMock;

const meta = {
  title: "Entities/Actions/EntityActionMenu",
  component: EntityActionMenu,
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "320px" } },
  },
  args: {
    entity: objectDetailMock,
    canCreateChild: true,
    canDuplicate: true,
    canFreeze: true,
    onFreeze: fn(done),
    onChangeTags: fn(done),
    loadOwnTags: async () => ["2024-Q1", "reference"],
  },
  decorators: [
    (Story) => (
      <EntityEditProvider onSave={async () => ({ ok: true })}>
        <Story />
      </EntityEditProvider>
    ),
  ],
} satisfies Meta<typeof EntityActionMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the menu, and returns the names of its entries. */
async function openMenu(
  canvas: ReturnType<typeof within>,
  userEvent: { click: (element: Element) => Promise<void> },
) {
  await userEvent.click(canvas.getByRole("button", { name: "More actions" }));
  const items = await screen.findAllByRole("menuitem");
  await waitFor(() => expect(items[0]).toBeVisible());
  return items.map((item) => item.textContent);
}

/** The child starts in the same collection. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "New child",
      "Duplicate",
      "Edit tags",
      "Freeze",
    ]);
    await expect(
      screen.getByRole("menuitem", { name: "New child" }),
    ).toHaveAttribute(
      "href",
      `/create/object?parent=${permId}&in=${encodeURIComponent(`/collection/${collection?.permId}`)}`,
    );
    await expect(
      screen.getByRole("menuitem", { name: "Duplicate" }),
    ).toHaveAttribute("href", `/create/object?from=${permId}`);
  },
};

/** The page loads again afterwards, and a notification confirms it. */
export const FreezeObject: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await openMenu(canvas, userEvent);
    await userEvent.click(screen.getByRole("menuitem", { name: "Freeze" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^Type the code/), code);
    await userEvent.click(dialog.getByRole("button", { name: "Freeze" }));
    await expect(args.onFreeze).toHaveBeenCalledWith("OBJECT", permId, [
      "frozenForDatasets",
      "frozenForParents",
      "frozenForComponents",
    ]);
    await waitFor(() => expect(getRouter().refresh).toHaveBeenCalled());
    // It fades in.
    await waitFor(() =>
      expect(screen.getByText(`${code} is frozen`)).toBeVisible(),
    );
  },
};

export const ChangeTags: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await openMenu(canvas, userEvent);
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit tags" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(
      dialog.getByLabelText("Your tags", { selector: "input" }),
      "new{Enter}",
    );
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(args.onChangeTags).toHaveBeenCalledWith("OBJECT", permId, {
      add: ["new"],
      remove: [],
    });
    await expect(tags).not.toContain("new");
    // It fades in.
    await waitFor(() => expect(screen.getByText("Tags saved")).toBeVisible());
  },
};

/** Who may only read can still tag. */
export const ReadOnly: Story = {
  args: { canCreateChild: false, canDuplicate: false, canFreeze: false },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual(["Edit tags"]);
  },
};

/** What is still possible with a frozen object that takes no children. */
export const Frozen: Story = {
  args: {
    entity: { ...objectDetailMock, frozen: true, frozenForChildren: true },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "New childFrozen for children",
      "Duplicate",
      "Edit tags",
      "Lock more",
    ]);
    await expect(
      screen.getByRole("menuitem", { name: /^New child/ }),
    ).toHaveAttribute("data-disabled");
  },
};

/** Tags and freezing wait until the changes are saved or discarded. */
export const WhileEditing: Story = {
  decorators: [
    (Story) => (
      <EntityEditProvider
        initialMode="edit"
        onSave={async () => ({ ok: true })}
      >
        <Story />
      </EntityEditProvider>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    await openMenu(canvas, userEvent);
    for (const name of [/^Edit tags/, /^Freeze/])
      await expect(screen.getByRole("menuitem", { name })).toHaveAttribute(
        "data-disabled",
      );
  },
};

export const Collection: Story = {
  args: { entity: qdCharCollections[0] },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "Edit tags",
      "Freeze",
    ]);
  },
};

/** Spaces and projects have no tags. */
export const Space: Story = {
  args: { entity: mockSpaceContents[0].space },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual(["Freeze"]);
  },
};

/** Without any action there is no menu. */
export const NoActions: Story = {
  args: { entity: mockSpaceContents[0].space, canFreeze: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
