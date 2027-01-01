import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { deleteDraft, readDraft, writeDraft } from "@/lib/drafts/draftStore";
import type { EntitySaveResult, SaveEntity } from "@/lib/entities/entityPatch";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { withMockName } from "@/lib/mocks/mockEntityProperties";
import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { ObjectRelation, ObjectSearchQuery } from "@/lib/objects/model";
import {
  relationDraftKey,
  RELATION_DRAFT_VERSION,
  toRelatedObject,
} from "@/lib/objects/objectRelations";
import { ObjectLinkForm } from "@/components/properties/reference/ObjectLinkForm.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { ObjectRelationFields } from "./ObjectRelationFields.client";

const DRAFT_KEY = "story:object-relations";

const find = (code: string) => allMockObjects.find((o) => o.code === code)!;
const idOf = (code: string) => find(code).permId;

/** The parents or children of a mock object. */
function relationOf(code: string, relation: ObjectRelation) {
  const object = find(code);
  return {
    relation,
    objects: (object[relation] ?? []).map(({ permId }) =>
      withMockName(allMockObjects.find((o) => o.permId === permId)!),
    ),
    exclude: [object.permId],
  };
}

const onSave = fn<SaveEntity>();

const meta = {
  title: "Entities/Relations/ObjectRelationFields",
  component: ObjectRelationFields,
  args: {
    ...relationOf("QD_HS_002", "parents"),
    onSearch: fn(async (query: ObjectSearchQuery) => searchObjectsMock(query)),
  },
  decorators: [
    (Story, { parameters }) => (
      <EntityEditProvider
        onSave={onSave}
        initialMode={parameters.startInView ? "view" : "edit"}
      >
        <div>
          <EntityEditButton />
        </div>
        <Story />
      </EntityEditProvider>
    ),
  ],
  beforeEach: async () => {
    onSave.mockReset();
    onSave.mockImplementation(async (): Promise<EntitySaveResult> => ({
      ok: true,
    }));
    await deleteDraft(relationDraftKey(DRAFT_KEY, "parents"));
  },
} satisfies Meta<typeof ObjectRelationFields>;

export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

async function addObject(
  { canvas, userEvent }: Pick<PlayContext, "canvas" | "userEvent">,
  code: string,
) {
  await userEvent.type(canvas.getByRole("combobox"), code);
  await userEvent.click(
    await screen.findByRole("option", { name: new RegExp(`^${code}`) }),
  );
}

/** For reading: the same table as in other sections. */
export const View: Story = {
  parameters: { startInView: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("table")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(canvas.queryByRole("table")).toBeNull();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
  },
};

/** Only the changes are sent, not the whole list. */
export const AddAndRemove: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    await addObject(context, "QD_MO_XRD_001");
    await expect(canvas.getAllByRole("listitem")[0]).toHaveTextContent(
      /^QD_MO_XRD_001.*Added$/,
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove QD_B1_001" }),
    );
    await expect(canvas.getByText("Removed")).toBeVisible();
    await expect(canvas.getByText(/^2 unsaved changes/)).toBeVisible();
    await userEvent.keyboard("{Control>}s{/Control}");
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        parents: { add: [idOf("QD_MO_XRD_001")], remove: [idOf("QD_B1_001")] },
      }),
    );
  },
};

/** Both changes can be taken back one by one; then nothing is left to save. */
export const TakeBack: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    await addObject(context, "QD_MO_XRD_001");
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove QD_MO_XRD_001" }),
    );
    // The button is gone, so the focus moves on.
    await expect(canvas.getByRole("combobox")).toHaveFocus();
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove QD_B1_001" }),
    );
    const keep = canvas.getByRole("button", { name: "Keep QD_B1_001" });
    await expect(keep).toHaveFocus();
    await userEvent.click(keep);
    await expect(canvas.queryByText(/unsaved change/)).toBeNull();
  },
};

/** *Discard* and its *Undo* include the relations. */
export const DiscardAndUndo: Story = {
  parameters: { startInView: true },
  play: async (context) => {
    const { canvas, userEvent } = context;
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await addObject(context, "QD_MO_XRD_001");
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.queryByText("QD_MO_XRD_001")).toBeNull();
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(await canvas.findByText("QD_MO_XRD_001")).toBeVisible();
  },
};

/** The bar names each changed object and leads to it. */
export const LedByBar: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove QD_HS_004" }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: /^1 unsaved change/ }),
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Parent QD_HS_004" }),
    );
    await expect(
      canvas.getByRole("button", { name: "Keep QD_HS_004" }),
    ).toHaveFocus();
  },
};

/** The first child of an object. */
export const Empty: Story = {
  args: relationOf("QD_HS_002", "children"),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Add child" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("list")).toBeNull();
  },
};

/** The object itself is frozen for this relation. */
export const Frozen: Story = {
  args: { ...relationOf("QD_EC_NOISE", "parents"), frozen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Frozen in openBIS/)).toBeVisible();
    await expect(canvas.queryByRole("combobox")).toBeNull();
    await expect(
      within(canvas.getByRole("listitem")).queryByRole("button"),
    ).toBeNull();
  },
};

/** The other object is frozen: only its link is locked. */
export const OtherEndFrozen: Story = {
  args: relationOf("QD_EC_TRANSISTOR_001", "children"),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /^Cannot be removed: QD_EC_NOISE/ }),
    ).toBeVisible();
    await expect(canvas.getByRole("combobox")).toBeVisible();
  },
};

/** openBIS refuses the change: it stays, with the reason in the bar. */
export const Refused: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    onSave.mockResolvedValue({
      ok: false,
      formError:
        "QD_MO_TEM_001 cannot be a parent of QD_HS_002, because it already descends from it.",
    });
    await addObject(context, "QD_MO_TEM_001");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      /descends from it/,
    );
    await expect(canvas.getByText("Added")).toBeVisible();
  },
};

/** Unsaved changes of an earlier visit, e.g. after a crash. */
export const DraftFound: Story = {
  parameters: { startInView: true },
  args: { draftKey: DRAFT_KEY },
  beforeEach: () =>
    writeDraft(relationDraftKey(DRAFT_KEY, "parents"), {
      version: RELATION_DRAFT_VERSION,
      savedAt: Date.parse("2026-03-01T11:58:00Z"),
      relation: {
        added: [
          toRelatedObject(withMockName(find("QD_MO_XRD_001")), "parents"),
        ],
        removed: [idOf("QD_B1_001")],
      },
    }),
  play: async ({ canvas, userEvent }) => {
    await expect(
      await canvas.findByText("QD_MO_XRD_001 added, QD_B1_001 removed"),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Restore" }));
    await expect(canvas.getByText(/^2 unsaved changes/)).toBeVisible();
    // Saving drops the draft.
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(async () =>
      expect(
        await readDraft(relationDraftKey(DRAFT_KEY, "parents")),
      ).toBeUndefined(),
    );
  },
};

/** A text that links an object can add it as a parent in the same step. */
export const AddedFromText: Story = {
  render: (args) => (
    <>
      <ObjectLinkForm onInsert={fn()} onSearch={args.onSearch} />
      <ObjectRelationFields {...args} />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("combobox", { name: "Object" }),
      "QD_B1_002",
    );
    await userEvent.click(
      await canvas.findByRole("option", { name: /^QD_B1_002/ }),
    );
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Also add as parent" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Insert link" }));
    await userEvent.click(canvas.getByRole("button", { name: /^Save/ }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        parents: { add: [idOf("QD_B1_002")], remove: [] },
      }),
    );
  },
};
