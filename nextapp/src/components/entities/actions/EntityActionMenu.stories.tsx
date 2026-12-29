import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type {
  DeletionResult,
  EntityActionResult,
} from "@/lib/entities/entityActions";
import { qdCharCollections } from "@/lib/mocks/mockCollection";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { toPlace } from "@/lib/mocks/newEntityChecks";
import { EntityTabsContext } from "@/components/shared/EntityEdit/entityTabsContext";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { EntityActionMenu } from "./EntityActionMenu.client";

const done = async (): Promise<EntityActionResult> => ({ ok: true });
const { permId, collection, code, tags = [] } = objectDetailMock;
const [{ space, projects }] = mockSpaceContents;
const targetProject = projects[1];
const noRights = {
  canFreeze: false,
  canFreezeFiles: false,
  canMove: false,
  canDelete: false,
};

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
    rights: {
      canFreeze: true,
      canFreezeFiles: true,
      canMove: true,
      canDelete: true,
    },
    contents: ["3 datasets"],
    onFreeze: fn(done),
    onChangeTags: fn(done),
    loadOwnTags: async () => ["2024-Q1", "reference"],
    onMove: fn(done),
    loadMovePlaces: async () => [toPlace(targetProject)],
    onDelete: fn(async (): Promise<DeletionResult> => ({
      ok: true,
      deletionId: "17",
    })),
    onRestore: fn(done),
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
      "Move",
      "Show history",
      "Freeze",
      "Delete",
    ]);
    await expect(
      screen.getByRole("menuitem", { name: "Show history" }),
    ).toHaveAttribute("href", `/object/${permId}/history`);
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

export const MoveObject: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await openMenu(canvas, userEvent);
    await userEvent.click(screen.getByRole("menuitem", { name: "Move" }));
    const dialog = within(await screen.findByRole("dialog"));
    const input = dialog.getByRole("combobox", { name: /^New project/ });
    await waitFor(() => expect(input).toBeEnabled());
    await userEvent.type(input, `${targetProject.code}{Enter}`);
    await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    await expect(args.onMove).toHaveBeenCalledWith(
      "OBJECT",
      permId,
      expect.objectContaining({
        kind: "PROJECT",
        permId: targetProject.permId,
      }),
    );
    await waitFor(() => expect(getRouter().refresh).toHaveBeenCalled());
    // It fades in.
    await waitFor(() =>
      expect(
        screen.getByText(`${code} moved to ${targetProject.code}`),
      ).toBeVisible(),
    );
  },
};

const closeTab = fn();

/**
 * The page above opens, and the tab of the object closes. The notification can
 * bring the object back from the trash.
 */
export const DeleteObjectAndUndo: Story = {
  parameters: {
    nextjs: { navigation: { pathname: `/object/${permId}` } },
  },
  decorators: [
    (Story) => (
      <EntityTabsContext
        value={{
          hasDraft: () => false,
          reportDraft: () => {},
          close: closeTab,
        }}
      >
        <Story />
      </EntityTabsContext>
    ),
  ],
  play: async ({ canvas, userEvent, args }) => {
    await openMenu(canvas, userEvent);
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^Reason/), "Broken");
    await userEvent.click(
      dialog.getByRole("button", { name: "Move to trash" }),
    );
    await expect(args.onDelete).toHaveBeenCalledWith(
      "OBJECT",
      permId,
      "Broken",
    );
    await waitFor(() =>
      expect(getRouter().replace).toHaveBeenCalledWith(
        `/collection/${collection?.permId}`,
      ),
    );
    await expect(closeTab).toHaveBeenCalledWith(`/object/${permId}`);

    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(args.onRestore).toHaveBeenCalledWith("17");
    await expect(
      await screen.findByRole("link", { name: "Open" }),
    ).toHaveAttribute("href", `/object/${permId}`);
  },
};

/** Who may only read can still tag. */
export const ReadOnly: Story = {
  args: { canCreateChild: false, canDuplicate: false, rights: noRights },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "Edit tags",
      "Show history",
    ]);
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
      "Move",
      "Show history",
      "Lock more",
      "DeleteFrozen",
    ]);
    await expect(
      screen.getByRole("menuitem", { name: /^New child/ }),
    ).toHaveAttribute("data-disabled");
  },
};

/** Everything but the links waits until the changes are saved or discarded. */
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
    for (const name of [/^Edit tags/, /^Move/, /^Freeze/, /^Delete/])
      await expect(screen.getByRole("menuitem", { name })).toHaveAttribute(
        "data-disabled",
      );
  },
};

export const Collection: Story = {
  args: { entity: qdCharCollections[0] },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "Search in this collection",
      "Edit tags",
      "Move",
      "Show history",
      "Freeze",
      "Delete",
    ]);
  },
};

/** Only an empty project can be deleted, and it has no tags. */
export const ProjectWithContent: Story = {
  args: { entity: projects[0], contents: ["2 collections"] },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "Search in this project",
      "Move",
      "Show history",
      "Freeze",
      "DeleteOnly possible when empty",
    ]);
    await expect(
      screen.getByRole("menuitem", { name: /^Delete/ }),
    ).toHaveAttribute("data-disabled");
  },
};

/** Whoever may change an object can freeze its files, but not the object. */
export const FreezeFiles: Story = {
  args: { rights: { ...noRights, canFreezeFiles: true } },
  play: async ({ canvas, userEvent, args }) => {
    await openMenu(canvas, userEvent);
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Freeze files" }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^Type the code/), code);
    await userEvent.click(dialog.getByRole("button", { name: "Freeze" }));
    await expect(args.onFreeze).toHaveBeenCalledWith("OBJECT", permId, "FILES");
    await waitFor(() =>
      expect(screen.getByText(`Files of ${code} are frozen`)).toBeVisible(),
    );
  },
};

/** A space has no tags, and is in nothing it could leave. */
export const Space: Story = {
  args: {
    entity: space,
    contents: [],
    rights: { ...noRights, canFreeze: true, canDelete: true },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(await openMenu(canvas, userEvent)).toEqual([
      "Search in this space",
      "Freeze",
      "Delete",
    ]);
  },
};

/** Without any right, what is in the space can still be searched. */
export const NoRights: Story = {
  args: { entity: space, rights: noRights },
  play: async ({ canvas, userEvent }) => {
    await openMenu(canvas, userEvent);
    await expect(
      screen.getByRole("menuitem", { name: "Search in this space" }),
    ).toHaveAttribute(
      "href",
      `/search?in=${encodeURIComponent(`/space/${space.permId}`)}`,
    );
  },
};
