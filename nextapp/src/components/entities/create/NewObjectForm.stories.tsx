import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor } from "storybook/test";

import { deleteDraft, readDraft } from "@/lib/drafts/draftStore";
import { findMockCollection } from "@/lib/mocks/mockCollection";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import type { NewObject, ObjectCreationResult } from "@/lib/objects/model";
import {
  getNewObjectMock,
  type NewObjectQuery,
} from "@/lib/objects/newObjectProvider";
import { NewObjectForm } from "./NewObjectForm.client";

const DRAFT_KEY = "story:new-object";
const CREATED = { permId: "20260301120000000-900001", code: "PRE12" };

function load(query: NewObjectQuery): NewObject {
  const newObject = getNewObjectMock(query);
  if (!newObject) throw new Error("Invalid mock data");
  return { ...newObject, draftKey: DRAFT_KEY };
}

const { permId: placeId } = findMockCollection("QD_STABILITY_TEST");
const stock = allMockObjects.find((o) => o.type.code === "PRECURSOR_SOLUTION")!;
const reference = allMockObjects.find(
  (o) => o.type.code === "REFERENCE_SAMPLE",
)!;

const meta = {
  title: "Entities/Create/NewObjectForm",
  component: NewObjectForm,
  args: {
    newObject: load({ typeCode: "PRECURSOR_SOLUTION", placeId }),
    onCreate: fn(async (): Promise<ObjectCreationResult> => ({
      ok: true,
      ...CREATED,
    })),
  },
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "600px" } },
  },
  beforeEach: () => deleteDraft(DRAFT_KEY),
} satisfies Meta<typeof NewObjectForm>;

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
        `/create/object?from=${CREATED.permId}&in=${placeId}&another=1`,
      ),
    );
  },
};

/** The form after *Create another*: it says that the last one was created. */
export const NextOfSeries: Story = {
  args: { newObject: load({ sourceId: stock.permId }), another: true },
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
  args: { newObject: load({ sourceId: reference.permId }) },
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
          ...args.newObject.properties,
          NAME: "Second flask",
          "REFERENCE_SAMPLE.LOT_NUMBER": "LOT-2",
        },
      }),
    );
  },
};

/** Opened from the main navigation, with many properties. */
export const ManyProperties: Story = {
  args: { newObject: load({ typeCode: "QUANTUM_DOT_SAMPLE" }) },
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

/** openBIS refuses it: everything typed stays, and the errors are at the fields. */
export const Refused: Story = {
  args: {
    onCreate: fn(async (): Promise<ObjectCreationResult> => ({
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
