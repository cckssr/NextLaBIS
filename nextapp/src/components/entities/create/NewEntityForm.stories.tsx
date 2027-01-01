import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { useState } from "react";
import { expect, fn, mocked, screen, waitFor, within } from "storybook/test";

import { deleteDraft, readDraft } from "@/lib/drafts/draftStore";
import type { EntityCreationResult, NewEntity } from "@/lib/entities/newEntity";
import { getNewDatasetMock } from "@/lib/datasets/newDatasetProvider";
import type { CreateDataset } from "@/lib/datasets/requestDataset";
import { getNewCollectionMock } from "@/lib/collections/newCollectionProvider";
import { findMockCollection, qdCharProject } from "@/lib/mocks/mockCollection";
import { permId } from "@/lib/mocks/entityBuilders";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { mockFile } from "@/lib/mocks/mockUploads";
import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { NewObjectQuery } from "@/lib/objects/model";
import { getNewObjectMock } from "@/lib/objects/newObjectProvider";
import { relationDraftKey } from "@/lib/objects/objectRelations";
import { toPlaceId } from "@/lib/utils/entityHref";
import { NewEntityForm } from "./NewEntityForm.client";

const DRAFT_KEY = "story:new-object";
const CREATED = { permId: permId("20260301120000000-900001"), code: "PRE12" };

function withStoryDraft(newEntity: NewEntity | null): NewEntity {
  if (!newEntity) throw new Error("Invalid mock data");
  return { ...newEntity, draftKey: DRAFT_KEY };
}

function load(query: NewObjectQuery): NewEntity {
  return withStoryDraft(getNewObjectMock(query));
}

function loadCollection(typeCode: string, projectId?: string): NewEntity {
  return withStoryDraft(getNewCollectionMock({ typeCode, projectId }));
}

const placeId = toPlaceId(findMockCollection("QD_STABILITY_TEST"));
const stock = allMockObjects.find((o) => o.type.code === "PRECURSOR_SOLUTION")!;
const reference = allMockObjects.find(
  (o) => o.type.code === "REFERENCE_SAMPLE",
)!;

const findObject = (code: string) =>
  allMockObjects.find((o) => o.code === code)!;
const withParents = findObject("QD_HS_002");

const loadDataset = (typeCode: string) =>
  withStoryDraft(
    getNewDatasetMock({ typeCode, placeId: toPlaceId(withParents) }),
  );

const meta = {
  title: "Entities/Create/NewEntityForm",
  component: NewEntityForm,
  args: {
    newEntity: load({ typeCode: "PRECURSOR_SOLUTION", placeId }),
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: true,
      ...CREATED,
    })),
    onCreateDataset: fn<CreateDataset>(async () => ({ ok: true, ...CREATED })),
    onSearchObjects: async (query) => searchObjectsMock(query),
  },
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "600px" } },
  },
  beforeEach: async () => {
    await deleteDraft(DRAFT_KEY);
    await deleteDraft(relationDraftKey(DRAFT_KEY, "parents"));
    await deleteDraft(relationDraftKey(DRAFT_KEY, "children"));
  },
} satisfies Meta<typeof NewEntityForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Creates the object and opens its page. Nothing is left as a draft. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Name/), "Zinc oleate");
    // An empty field that is filled in needs no "Was: empty".
    await expect(canvas.queryByText(/^Was/)).toBeNull();
    await userEvent.keyboard("{Control>}s{/Control}");
    await expect(args.onCreate).toHaveBeenCalledWith({
      typeCode: "PRECURSOR_SOLUTION",
      placeId,
      code: undefined,
      properties: { NAME: "Zinc oleate" },
      parents: [],
      children: [],
    });
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith(
        `/object/${CREATED.permId}`,
      ),
    );
    await waitFor(() =>
      expect(screen.getByText("PRE12 created")).toBeVisible(),
    );
    await expect(await readDraft(DRAFT_KEY)).toBeUndefined();
  },
};

/** A type without mandatory properties needs no input at all. */
export const NothingEntered: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledOnce();
  },
};

/** For a series: the next form starts with the values of the last object. */
export const CreateAnother: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Name/), "Batch 1");
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Create another" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith(
        `/create/object?from=${CREATED.permId}&in=${encodeURIComponent(placeId)}&another=1`,
      ),
    );
  },
};

/** The form after *Create another*: it says that the last one was created. */
export const NextOfSeries: Story = {
  args: { newEntity: load({ sourceId: stock.permId }), another: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeChecked();
    await expect(canvas.getByText(/created\./)).toBeVisible();
    await waitFor(() => expect(canvas.getByLabelText(/^Name/)).toHaveFocus());
  },
};

/**
 * Starts with the values of another object, except those that have to be
 * unique. All values are sent, not only the changed ones.
 */
export const Duplicate: Story = {
  args: { newEntity: load({ sourceId: reference.permId }) },
  play: async ({ canvas, userEvent, args }) => {
    const name = canvas.getByLabelText(/^Name/);
    await waitFor(() => expect(name).toHaveFocus());
    // The name is selected, so typing replaces it.
    await userEvent.keyboard("Second flask");
    await expect(name).toHaveValue("Second flask");
    await expect(canvas.getByText(/^Was/)).toBeVisible();
    const lot = canvas.getByLabelText(/^Lot number/);
    await expect(lot).toHaveValue("");
    await userEvent.type(lot, "LOT-2");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        properties: {
          ...args.newEntity.properties,
          NAME: "Second flask",
          "REFERENCE_SAMPLE.LOT_NUMBER": "LOT-2",
        },
      }),
    );
  },
};

/**
 * A duplicate starts with the parents of its source, which can be removed. Its
 * children stay with the source.
 */
export const DuplicateWithParents: Story = {
  args: { newEntity: load({ sourceId: withParents.permId }) },
  play: async ({ canvas, userEvent, args }) => {
    const parents = within(canvas.getByRole("region", { name: "Parents" }));
    await expect(parents.getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(
      parents.getByRole("button", { name: "Remove QD_B1_001" }),
    );
    const children = within(canvas.getByRole("region", { name: "Children" }));
    await userEvent.type(children.getByRole("combobox"), "QD_MO_TEM_001");
    await userEvent.click(
      await screen.findByRole("option", { name: /^QD_MO_TEM_001/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await waitFor(() =>
      expect(args.onCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          parents: [findObject("QD_HS_004").permId],
          children: [findObject("QD_MO_TEM_001").permId],
        }),
      ),
    );
  },
};

/** Opened from the main navigation, with many properties. */
export const ManyProperties: Story = {
  args: { newEntity: load({ typeCode: "QUANTUM_DOT_SAMPLE" }) },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).not.toHaveBeenCalled();
    await expect(
      await canvas.findByRole("button", { name: /fields need attention$/ }),
    ).toBeVisible();
    // The first one on the page, not the first property.
    await waitFor(() =>
      expect(
        canvas.getByRole("combobox", { name: /^Project or collection/ }),
      ).toHaveFocus(),
    );
  },
};

/**
 * openBIS demands values that nobody can enter here, because a script manages
 * them. The notice says so before the user has filled in the rest.
 */
export const MandatoryManagedByScript: Story = {
  args: { newEntity: load({ typeCode: "SCINTILLATION", placeId }) },
  play: async ({ canvas }) => {
    const notice = await canvas.findByRole("alert");
    await expect(notice).toHaveTextContent("cannot be created here");
    await expect(notice).toHaveTextContent(
      "Acquisition log: a script in openBIS manages this value",
    );
  },
};

/** A duplicate takes these values from its source, so it can be created. */
export const DuplicateWithManagedValues: Story = {
  args: {
    newEntity: load({
      sourceId: allMockObjects.find((o) => o.type.code === "SCINTILLATION")!
        .permId,
    }),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.queryByRole("alert")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await waitFor(() =>
      expect(args.onCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          properties: expect.objectContaining({
            "SCINTILLATION.ACQUISITION_LOG": expect.anything(),
          }),
        }),
      ),
    );
  },
};

/**
 * openBIS demands a value that nobody can enter here, such as a legacy
 * material. The notice and the field say why.
 */
export const MandatoryWithoutEditor: Story = {
  args: {
    newEntity: load({ typeCode: "INSTRUMENT", placeId }),
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: false,
      propertyErrors: { "INSTRUMENT.REFERENCE_MATERIAL": "Required" },
    })),
  },
  play: async ({ canvas }) => {
    const notice = await canvas.findByRole("alert");
    await expect(notice).toHaveTextContent("Reference material used");
    // Once in the notice, once as the label of the field.
    await expect(canvas.getAllByText(/^Reference material used/)).toHaveLength(
      2,
    );
  },
};

/** openBIS refuses it: everything typed stays, and the errors are at the fields. */
export const Refused: Story = {
  args: {
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: false,
      formError: "The project is frozen.",
      propertyErrors: { NAME: "Has to be unique, but PRE1 has the same value" },
    })),
  },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByLabelText(/^Name/);
    await userEvent.type(name, "Zinc oleate");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("frozen");
    await expect(canvas.getByText(/^Has to be unique/)).toBeVisible();
    await expect(name).toHaveValue("Zinc oleate");
    await expect(getRouter().push).not.toHaveBeenCalled();
  },
};

/**
 * A collection. Its generated code starts with the one of the project, and
 * there is no *Create another*.
 */
export const Collection: Story = {
  args: {
    newEntity: loadCollection(
      "SYNTHETIC_SAMPLE_BATCH",
      toPlaceId(qdCharProject),
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByText(/starting with QD_CHAR_2024_EXP_\./),
    ).toBeVisible();
    await expect(canvas.queryByRole("checkbox")).toBeNull();
    await userEvent.type(canvas.getByLabelText(/^Name/), "InP series");
    await userEvent.click(canvas.getByRole("combobox", { name: /^Status/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Planned" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledWith({
      typeCode: "SYNTHETIC_SAMPLE_BATCH",
      placeId: toPlaceId(qdCharProject),
      code: undefined,
      properties: {
        NAME: "InP series",
        "SYNTHETIC_SAMPLE_BATCH.STATUS": "PLANNED",
      },
    });
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith(
        `/collection/${CREATED.permId}`,
      ),
    );
  },
};

/** A type without properties: only place and code are left. */
export const CollectionWithoutProperties: Story = {
  args: {
    newEntity: loadCollection("STABILITY_TEST"),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.queryByRole("heading", { name: "Properties" }),
    ).toBeNull();
    // Without a project, nobody knows how the code will start.
    await expect(
      canvas.getByText("Leave empty for the next free one."),
    ).toBeVisible();
    await userEvent.type(
      canvas.getByRole("combobox", { name: /^Project/ }),
      "plasmonics{Enter}",
    );
    await expect(canvas.getByText(/PLASMONICS_EXP_/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledOnce();
  },
};

/** *New child* on the page of an object: it is linked as parent already. */
export const NewChild: Story = {
  args: {
    newEntity: load({
      typeCode: "PRECURSOR_SOLUTION",
      placeId,
      parentId: withParents.permId,
    }),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/It becomes a child of/)).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /^Back to/ }),
    ).toHaveAttribute("href", `/object/${withParents.permId}`);
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ parents: [withParents.permId] }),
    );
  },
};

/** A dataset has files instead of a place and a code. */
export const Dataset: Story = {
  args: { newEntity: loadDataset("RAW_DATA") },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    await expect(canvas.queryByLabelText(/^Code/)).toBeNull();
    await userEvent.type(canvas.getByLabelText(/^Name/), "Spectrum");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(canvas.getByText("Choose at least one file")).toBeVisible();
    await expect(args.onCreateDataset).not.toHaveBeenCalled();

    await userEvent.upload(
      canvasElement.querySelector<HTMLInputElement>("input[type=file]")!,
      mockFile("pl.csv"),
    );
    await canvas.findByText("pl.csv");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreateDataset).toHaveBeenCalledWith(
      {
        typeCode: "RAW_DATA",
        placeId: toPlaceId(withParents),
        properties: { NAME: "Spectrum" },
      },
      [expect.objectContaining({ path: "pl.csv" })],
      expect.anything(),
    );
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith(
        `/dataset/${CREATED.permId}`,
      ),
    );
  },
};

/** Leaving the page stops the upload, so that no dataset appears later. */
export const DatasetLeftDuringUpload: Story = {
  args: {
    newEntity: loadDataset("RAW_DATA"),
    onCreateDataset: fn<CreateDataset>(() => new Promise(() => {})),
  },
  render: function Render(args) {
    const [isOpen, setIsOpen] = useState(true);
    return (
      <>
        <button onClick={() => setIsOpen(false)}>Other page</button>
        {isOpen && <NewEntityForm {...args} />}
      </>
    );
  },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    await userEvent.upload(
      canvasElement.querySelector<HTMLInputElement>("input[type=file]")!,
      mockFile("pl.csv"),
    );
    await canvas.findByText("pl.csv");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreateDataset).toHaveBeenCalledOnce();
    const { signal } = mocked(args.onCreateDataset!).mock.calls[0][2];
    await expect(signal?.aborted).toBe(false);
    await userEvent.click(canvas.getByRole("button", { name: "Other page" }));
    await expect(signal?.aborted).toBe(true);
  },
};

/** The user can stop the upload; files and values stay. */
export const DatasetUploadCancelled: Story = {
  args: {
    newEntity: loadDataset("RAW_DATA"),
    onCreateDataset: fn<CreateDataset>(
      (_creation, _items, { signal, onProgress }) =>
        new Promise((resolve) => {
          onProgress?.({ sent: 400, total: 1_200, files: 0 });
          signal?.addEventListener("abort", () =>
            resolve({ ok: false, formError: "The upload was cancelled." }),
          );
        }),
    ),
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.upload(
      canvasElement.querySelector<HTMLInputElement>("input[type=file]")!,
      mockFile("pl.csv"),
    );
    await canvas.findByText("pl.csv");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await userEvent.click(
      await canvas.findByRole("button", { name: "Cancel upload" }),
    );
    await expect(
      await canvas.findByText("The upload was cancelled."),
    ).toBeVisible();
    await expect(canvas.getByText("pl.csv")).toBeVisible();
  },
};
