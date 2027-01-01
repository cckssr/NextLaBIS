import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { deleteDraft, writeDraft } from "@/lib/drafts/draftStore";
import {
  objectDetailAssignments,
  objectDetailFrozenMock,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockComments } from "@/lib/mocks/mockComments";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import type { PropertyAssignment } from "@/lib/properties/model";
import { PROPERTY_DRAFT_VERSION } from "@/lib/properties/form/propertyDraft";
import { EntityTabsContext } from "@/components/shared/EntityEdit/entityTabsContext";
import { entityHref } from "@/lib/utils/entityHref";
import { EntityActionMenu } from "../actions/EntityActionMenu.client";
import { Breadcrumbs } from "./Breadcrumbs.client";
import { EntityTable } from "../tables/EntityTable.client";
import { EditableEntityPage } from "./EditableEntityPage.server";

const DRAFT_KEY = "story:editable-entity-page";

const meta = {
  title: "Entities/Page/EditableEntityPage",
  component: EditableEntityPage<typeof objectDetailMock>,
  // The stories use the real section anchors, which are unique per page.
  parameters: {
    docs: { story: { inline: false, height: "600px" } },
    nextjs: { appDirectory: true },
  },
  args: {
    entity: objectDetailMock,
    name: null,
    properties: {
      assignments: objectDetailAssignments,
      referenceObjects: mockReferenceObjects,
      draftKey: DRAFT_KEY,
    },
    breadcrumbs: (
      <Breadcrumbs
        crumbs={getBreadcrumbsMock("OBJECT", objectDetailMock.permId)}
      />
    ),
    actions: (
      <EntityActionMenu
        entity={objectDetailMock}
        rights={{
          canFreeze: true,
          canFreezeFiles: true,
          canMove: true,
          canDelete: true,
        }}
      />
    ),
    sections: {
      parents: { count: 0, content: <EntityTable rows={[]} /> },
      children: {
        count: 1,
        content: <EntityTable rows={[objectDetailFrozenMock]} />,
      },
    },
  },
  beforeEach: () => deleteDraft(DRAFT_KEY),
} satisfies Meta<typeof EditableEntityPage<typeof objectDetailMock>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** *Properties* comes first, then the sections of the route. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const headings = canvas
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    await expect(headings).toEqual([
      "Identification",
      "Properties",
      "Parents (0)",
      "Children (1)",
    ]);
    // The navigation of the page lists the sections of the properties, too.
    const nav = canvas.getByRole("navigation", { name: "On this page" });
    await expect(
      within(nav).getByRole("link", { name: "Storage" }),
    ).toBeVisible();
  },
};

/** The whole page has one edit mode. */
export const Edit: Story = {
  play: async ({ canvas, userEvent }) => {
    // *Edit* is next to the name, not at the section it edits.
    const header = canvas.getByRole("heading", { level: 1 }).closest("header")!;
    await expect(
      within(header).getByRole("button", { name: "Edit" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(canvas.getByLabelText(/^Sample name/)).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
  },
};

const reportDraft = fn();
const objectPath = entityHref("OBJECT", objectDetailMock.permId);

/**
 * The user left the page with an unsaved change and comes back to its tab:
 * the page goes on where it was, without asking about the draft.
 */
export const BackInTab: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: objectPath } },
  },
  decorators: [
    (Story) => (
      <EntityTabsContext
        value={{ hasDraft: () => true, reportDraft, close: fn() }}
      >
        <Story />
      </EntityTabsContext>
    ),
  ],
  beforeEach: async () => {
    reportDraft.mockClear();
    await writeDraft(DRAFT_KEY, {
      version: PROPERTY_DRAFT_VERSION,
      savedAt: Date.parse("2026-03-01T11:58:00Z"),
      properties: {
        "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": {
          dataType: "REAL",
          base: "4.2",
          value: "5.1",
        },
      },
    });
    return () => deleteDraft(DRAFT_KEY);
  },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText(/^1 unsaved change/)).toBeVisible();
    await expect(canvas.getByLabelText(/^Particle size/)).toHaveValue("5.1");
    await expect(canvas.queryByText(/^Unsaved changes from/)).toBeNull();
    // The tab never loses its mark on the way.
    await expect(reportDraft).not.toHaveBeenCalledWith(objectPath, false);
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(reportDraft).toHaveBeenLastCalledWith(objectPath, false);
  },
};

/**
 * Only entity pages have a tab. Any other page with an edit mode, e.g. to
 * create an object, asks before the user leaves unsaved changes.
 */
export const PageWithoutTab: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/create" } },
  },
  decorators: BackInTab.decorators,
  play: async (context) => {
    const { canvas, userEvent } = context;
    reportDraft.mockClear();
    await Edit.play?.(context);
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "X");
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await userEvent.click(within(trail).getAllByRole("link")[0]);
    await expect(
      await screen.findByRole("dialog", { name: "Leave without saving?" }),
    ).toBeInTheDocument();
    await expect(reportDraft).not.toHaveBeenCalled();
  },
};

/** openBIS rejects every change of a frozen entity. */
export const Frozen: Story = {
  args: { entity: objectDetailFrozenMock },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
    // The badge next to the name says why.
    const header = canvas.getByRole("heading", { level: 1 }).closest("header")!;
    await expect(within(header).getByText("Frozen")).toBeVisible();
  },
};

/** Everything can be read, but there is nothing to edit with. */
export const ReadOnly: Story = {
  args: { canEdit: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
    await expect(canvas.getAllByText("QD_B1_001")[0]).toBeVisible();
  },
};

/** The type of the entity has no properties, so there is nothing to edit. */
export const NoProperties: Story = {
  args: {
    properties: { assignments: [], referenceObjects: [], draftKey: DRAFT_KEY },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
    await expect(
      canvas.getByText("This type has no properties."),
    ).toBeVisible();
  },
};

/** Without properties, an editable section is enough for *Edit*. */
export const OnlyRelations: Story = {
  args: {
    ...NoProperties.args,
    sections: {
      parents: { count: 0, editable: true, content: "Search field" },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(canvas.getByText("Search field")).toBeVisible();
    await waitFor(() =>
      expect(canvas.getByText("This type has no properties.")).toHaveFocus(),
    );
  },
};

/** Files need no edit mode, so the area to drop them is no reason for *Edit*. */
export const OnlyFiles: Story = {
  args: {
    ...NoProperties.args,
    sections: {
      files: { count: 0, shownEmpty: true, content: "Drop files here" },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Drop files here")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
  },
};

const commentLogAssignment: PropertyAssignment = {
  propertyType: {
    code: "XMLCOMMENTS",
    label: "Comments log",
    dataType: "XML",
    managedInternally: true,
  },
  mandatory: false,
  ordinal: 99,
  showInEditView: true,
};
const withCommentLog = {
  entity: {
    ...objectDetailMock,
    properties: { ...objectDetailMock.properties, XMLCOMMENTS: "<root/>" },
  },
  properties: {
    assignments: [...objectDetailAssignments, commentLogAssignment],
    referenceObjects: mockReferenceObjects,
    draftKey: DRAFT_KEY,
  },
};

/** Comments have a section of their own, not a field with XML. */
export const WithComments: Story = {
  args: {
    ...withCommentLog,
    comments: { readable: true, comments: mockComments },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Comments (2)" }),
    ).toBeVisible();
    await expect(canvas.getByLabelText("New comment")).toBeVisible();
    await expect(canvas.queryByText("Comments log")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(canvas.queryByText("Comments log")).toBeNull();
    await expect(canvas.getByLabelText("New comment")).toBeVisible();
  },
};

/** openBIS accepts no comments for a frozen entity. */
export const FrozenWithComments: Story = {
  args: {
    ...WithComments.args,
    entity: { ...withCommentLog.entity, frozen: true },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Aliquot taken/)).toBeVisible();
    await expect(canvas.queryByLabelText("New comment")).toBeNull();
  },
};

/** The property holds something else: it is neither shown nor changed. */
export const UnreadableComments: Story = {
  args: { ...withCommentLog, comments: { readable: false } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^The stored comments are not in the format/),
    ).toBeVisible();
    await expect(canvas.queryByLabelText("New comment")).toBeNull();
  },
};
