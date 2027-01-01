import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within, fn } from "storybook/test";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { deleteDraft, writeDraft } from "@/lib/drafts/draftStore";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { PROPERTY_DRAFT_VERSION } from "@/lib/properties/form/propertyDraft";
import { EntityTabsContext } from "@/components/shared/EntityEdit/entityTabsContext";
import { entityHref } from "@/lib/utils/entityHref";
import { EntityActionMenu } from "../actions/EntityActionMenu.client";
import { Breadcrumbs } from "./Breadcrumbs.client";
import { EntityTable } from "../tables/EntityTable.client";
import { DescribedEntityPage } from "./DescribedEntityPage.server";

const DRAFT_KEY = "story:described-entity-page";
const [{ space, projects }] = mockSpaceContents;
const [project] = projects;

const meta = {
  title: "Entities/Page/DescribedEntityPage",
  component: DescribedEntityPage,
  // The stories use the real section anchors, which are unique per page.
  parameters: {
    docs: { story: { inline: false, height: "600px" } },
    nextjs: { appDirectory: true },
  },
  args: {
    entity: space,
    draftKey: DRAFT_KEY,
    breadcrumbs: (
      <Breadcrumbs crumbs={getBreadcrumbsMock("SPACE", space.code)} />
    ),
    actions: (
      <EntityActionMenu
        entity={space}
        rights={{
          canFreeze: true,
          canFreezeFiles: false,
          canMove: false,
          canDelete: true,
        }}
      />
    ),
    sections: {
      projects: {
        count: projects.length,
        content: <EntityTable rows={projects} />,
      },
    },
  },
  beforeEach: () => deleteDraft(DRAFT_KEY),
} satisfies Meta<typeof DescribedEntityPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** *Description* comes first, then the sections of the route. */
export const Space: Story = {
  play: async ({ canvas }) => {
    const headings = canvas
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    await expect(headings).toEqual([
      "Identification",
      "Description",
      `Projects (${projects.length})`,
    ]);
  },
};

export const Project: Story = {
  args: {
    entity: project,
    breadcrumbs: (
      <Breadcrumbs crumbs={getBreadcrumbsMock("PROJECT", project.permId)} />
    ),
    sections: {
      collections: { count: 0, content: <EntityTable rows={[]} /> },
    },
  },
};

export const Edit: Story = {
  play: async ({ canvas, userEvent }) => {
    // *Edit* is next to the name, not at the section it edits.
    const header = canvas.getByRole("heading", { level: 1 }).closest("header")!;
    await expect(
      within(header).getByRole("button", { name: "Edit" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(
      await canvas.findByRole(
        "textbox",
        { name: "Description" },
        { timeout: 5000 },
      ),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
  },
};

const reportDraft = fn();
const spacePath = entityHref("SPACE", space.code);

/** The user comes back to the tab: the page goes on where it was. */
export const BackInTab: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: spacePath } },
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
        DESCRIPTION: {
          dataType: "MULTILINE_VARCHAR",
          base: space.description ?? null,
          value: "<p>Half a sentence</p>",
        },
      },
    });
    return () => deleteDraft(DRAFT_KEY);
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^1 unsaved change/)).toBeVisible();
    await expect(await canvas.findByText("Half a sentence")).toBeVisible();
    await expect(canvas.queryByText(/^Unsaved changes from/)).toBeNull();
    await expect(reportDraft).not.toHaveBeenCalledWith(spacePath, false);
  },
};

/** openBIS rejects every change of a frozen entity. */
export const Frozen: Story = {
  args: { entity: { ...space, frozen: true } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
    // The badge next to the name says why.
    const header = canvas.getByRole("heading", { level: 1 }).closest("header")!;
    await expect(within(header).getByText("Frozen")).toBeVisible();
  },
};

/** The user cannot change the entity: no *Edit*, everything else stays. */
export const ReadOnly: Story = {
  args: { canEdit: false, draftKey: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Description" }),
    ).toBeVisible();
  },
};
