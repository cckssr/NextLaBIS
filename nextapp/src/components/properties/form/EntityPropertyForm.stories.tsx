import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";

import {
  deleteDraft,
  readDraft,
  writeDraft,
} from "../../../lib/drafts/draftStore";
import {
  manyPropertiesMock,
  objectDetailAssignments,
  objectDetailInvalidMock,
  objectDetailMock,
} from "../../../lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "../../../lib/mocks/mockObjectReferences";
import {
  propertyEdgeCaseValues,
  quantumDotValuesNew,
  quantumDotValuesPartial,
} from "../../../lib/mocks/mockPropertyTypes";
import { NUMBER_ERRORS } from "../../../lib/properties/numberFormat";
import {
  PROPERTY_DRAFT_MAX_AGE_MS,
  PROPERTY_DRAFT_VERSION,
  type PropertyDraft,
  type PropertyDraftEntries,
} from "../../../lib/properties/propertyDraft";
import type { PropertySaveResult } from "../../../lib/properties/propertySave";
import { EntityPropertyForm } from "./EntityPropertyForm.client";
import { PROPERTY_FORM_ERRORS } from "./usePropertyForm";

const saveSucceeds = async (): Promise<PropertySaveResult> => ({ ok: true });

const meta = {
  title: "Properties/EntityPropertyForm",
  component: EntityPropertyForm,
  args: {
    assignments: objectDetailAssignments,
    properties: objectDetailMock.properties,
    objects: mockReferenceObjects,
    onSave: fn(saveSucceeds),
  },
  argTypes: {
    initialMode: { control: "inline-radio", options: ["view", "edit"] },
  },
  // Both are read once.
  render: (args) => <EntityPropertyForm key={args.initialMode} {...args} />,
} satisfies Meta<typeof EntityPropertyForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sections in the order of their first property; every property is shown. */
export const View: Story = {
  play: async ({ canvas, canvasElement }) => {
    const headings = canvas.getAllByRole("heading").map((h) => h.textContent);
    await expect(headings).toEqual([
      "General",
      "Composition",
      "Optical properties",
      "Storage",
      "Measurement",
      "Notes",
    ]);
    await expect(
      canvasElement.querySelectorAll("[data-property]"),
    ).toHaveLength(objectDetailAssignments.length);
  },
};

/**
 * Every data type as an input. Computed, multi-value, `ARRAY_*` and
 * spreadsheet properties are read-only; the legacy material is hidden in
 * edit forms (`showInEditView = false`).
 */
export const Edit: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByLabelText(/^Sample name/)).toHaveValue(
      "QD_B1_001",
    );
    await expect(
      canvasElement.querySelector('[data-property="LEGACY_MATERIAL"]'),
    ).toBeNull();
    const locked = [
      "BAND_GAP_EV",
      "SHELL_MATERIALS",
      "ABSORPTION_PEAKS_NM",
      "SPECTRUM_TABLE",
    ];
    for (const code of locked) {
      const field = canvasElement.querySelector(`[data-property="${code}"]`);
      await expect(field).toHaveTextContent("Not editable");
      await expect(field?.querySelector("input, textarea")).toBeNull();
    }
  },
};

/** Unset properties show a dash in view mode. */
export const PartlyFilled: Story = {
  args: { properties: quantumDotValuesPartial },
};

/** Creating an entity: starts in edit mode with nothing set. */
export const NewObject: Story = {
  args: { properties: quantumDotValuesNew, initialMode: "edit" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No changes")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Cancel" })).toBeNull();
  },
};

/** Editing sends only what changed, also for codes with a dot. */
export const SaveChanges: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));

    const size = canvas.getByLabelText(/^Particle size/);
    await userEvent.clear(size);
    await userEvent.type(size, "5.1");
    await userEvent.clear(canvas.getByLabelText(/^TEM operator/));
    await expect(canvas.getByText("2 unsaved changes")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledOnce();
    await expect(args.onSave).toHaveBeenCalledWith({
      PARTICLE_SIZE_NM: "5.1",
      "TEM.OPERATOR": null,
    });
    const edit = await canvas.findByRole("button", { name: "Edit" });
    await waitFor(() => expect(edit).toHaveFocus());
    await expect(canvas.getByText("5.1")).toBeVisible();

    // The saved values are the new starting point.
    await userEvent.click(edit);
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/** Saving without a change does not write anything. */
export const SaveWithoutChanges: Story = {
  args: { initialMode: "view" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await canvas.findByRole("button", { name: "Edit" }),
    ).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** Enter does not save: barcode scanners can send it after a value. */
export const EnterDoesNotSave: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "X{Enter}");
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
  },
};

/** Missing mandatory properties block saving; the first one gets the focus. */
export const MandatoryMissing: Story = {
  args: { properties: quantumDotValuesNew, initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(
      canvas.getAllByText(PROPERTY_FORM_ERRORS.required),
    ).toHaveLength(4);
    const name = canvas.getByLabelText(/^Sample name/);
    await waitFor(() => expect(name).toHaveFocus());

    await userEvent.type(name, "QD_NEW");
    await expect(canvas.getByText("3 fields need attention")).toBeVisible();
  },
};

/** Stored values that do not parse are shown, and do not block a save. */
export const InvalidStoredValues: Story = {
  args: {
    properties: objectDetailInvalidMock.properties,
    initialMode: "edit",
  },
  play: async ({ canvas, userEvent, args }) => {
    const temperature = canvas.getByLabelText(/^Storage temperature/);
    await expect(temperature).toHaveValue("-20 °C");
    await userEvent.type(canvas.getByLabelText(/^Batch number/), "B");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledOnce();
    await expect(args.onSave).toHaveBeenCalledWith({
      BATCH_NUMBER: "BATCH_001B",
    });
  },
};

/** The same values in view mode. */
export const InvalidStoredValuesInView: Story = {
  args: { properties: objectDetailInvalidMock.properties },
};

/** Emptying a mandatory property with an invalid stored value blocks. */
export const InvalidStoredValueCleared: Story = {
  args: {
    properties: objectDetailInvalidMock.properties,
    initialMode: "edit",
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByLabelText(/^Storage temperature/));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(canvas.getByText(PROPERTY_FORM_ERRORS.required)).toBeVisible();
  },
};

/** Input that does not parse blocks saving, and discarding removes it. */
export const DiscardInvalidInput: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const score = canvas.getByLabelText(/^Quality score/);
    await userEvent.clear(score);
    await userEvent.type(score, "abc");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(canvas.getByText(NUMBER_ERRORS.integer)).toBeVisible();
    await expect(canvas.getByText("1 field needs attention")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(canvas.getByLabelText(/^Quality score/)).toHaveValue("92");
    await expect(canvas.queryByText(NUMBER_ERRORS.integer)).toBeNull();
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/**
 * openBIS rejects the change: errors show at their field, everything that
 * has no input (here a computed property) above the buttons.
 */
export const ServerErrors: Story = {
  args: {
    initialMode: "edit",
    onSave: fn(
      async (): Promise<PropertySaveResult> => ({
        ok: false,
        formError: "Validation script: expiry must be after synthesis.",
        propertyErrors: {
          BATCH_NUMBER: "Must be unique.",
          BAND_GAP_EV: "Script failed.",
        },
      }),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const batch = canvas.getByLabelText(/^Batch number/);
    await userEvent.type(batch, "2");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("expiry must be after synthesis");
    await expect(alert).toHaveTextContent("Band gap (eV): Script failed.");
    await expect(canvas.getByText("Must be unique.")).toBeVisible();
    // The input is kept and focused, so the user can go on.
    await expect(batch).toHaveValue("BATCH_0012");
    await waitFor(() => expect(batch).toHaveFocus());

    await userEvent.type(batch, "3");
    await expect(canvas.queryByText("Must be unique.")).toBeNull();
  },
};

/** The request itself fails, e.g. no connection: nothing typed is lost. */
export const SaveFails: Story = {
  args: {
    initialMode: "edit",
    onSave: fn(async () => {
      throw new Error("offline");
    }),
  },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByLabelText(/^Sample name/);
    await userEvent.type(name, "X");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      PROPERTY_FORM_ERRORS.saveFailed,
    );
    await expect(name).toHaveValue("QD_B1_001X");
  },
};

/** Inputs are locked while the save runs. */
export const Saving: Story = {
  args: {
    initialMode: "edit",
    onSave: fn(() => new Promise<PropertySaveResult>(() => {})),
  },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByLabelText(/^Sample name/);
    await userEvent.type(name, "X");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(name).toBeDisabled());
    await expect(
      canvas.getByRole("button", { name: "Discard" }),
    ).toBeDisabled();
  },
};

/** A frozen entity has no edit mode. */
export const Frozen: Story = {
  args: { frozen: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
    await expect(canvas.getByText(/^Frozen in openBIS/)).toBeVisible();
  },
};

/** Long text, Unicode and extreme numbers. */
export const EdgeCaseValues: Story = {
  args: {
    properties: { ...objectDetailMock.properties, ...propertyEdgeCaseValues },
  },
};

async function expectNoOverflow(canvasElement: HTMLElement) {
  const box = canvasElement.querySelector("[data-testid=container]");
  await expect(box?.scrollWidth).toBeLessThanOrEqual(box?.clientWidth ?? 0);
}

/** In a panel: one or two columns, whatever the window's width is. */
export const NarrowContainer: Story = {
  args: {
    initialMode: "edit",
    properties: { ...objectDetailMock.properties, ...propertyEdgeCaseValues },
  },
  decorators: [
    (Story) => (
      <Box w={360} data-testid="container" style={{ overflowX: "auto" }}>
        <Story />
      </Box>
    ),
  ],
  play: ({ canvasElement }) => expectNoOverflow(canvasElement),
};

/** [NarrowContainer](?path=/story/properties-entitypropertyform--narrow-container) in view mode. */
export const NarrowContainerInView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, initialMode: "view" },
};

/** 104 properties: typing only renders the edited field. */
export const ManyProperties: Story = {
  args: { ...manyPropertiesMock, initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Sample name 4/), "X");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledOnce();
    await expect(args.onSave).toHaveBeenCalledWith({
      SAMPLE_NAME_4: "QD_B1_001X",
    });
  },
};

/** The entity type has no properties assigned. */
export const NoProperties: Story = {
  args: { assignments: [], properties: {} },
};

const DRAFT_KEY = "story:entity-property-form";

function draftOf(
  properties: PropertyDraftEntries,
  savedAt = Date.parse("2026-02-28T17:42:00Z"),
): PropertyDraft {
  return { version: PROPERTY_DRAFT_VERSION, savedAt, properties };
}

const sizeDraft: PropertyDraftEntries = {
  PARTICLE_SIZE_NM: { dataType: "REAL", base: "4.2", value: "5.1" },
};

/** Story setup: this draft is stored when the form opens. */
function withDraft(draft: PropertyDraft | null) {
  return async () => {
    if (draft) await writeDraft(DRAFT_KEY, draft);
    else await deleteDraft(DRAFT_KEY);
    return () => deleteDraft(DRAFT_KEY);
  };
}

/** Changes are kept in the browser while editing, and gone after a save. */
export const DraftIsKept: Story = {
  args: { draftKey: DRAFT_KEY, initialMode: "edit" },
  beforeEach: withDraft(null),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "X");
    // Input that does not parse is kept, too.
    await userEvent.type(canvas.getByLabelText(/^Measurement settings/), "x");
    await expect(
      await canvas.findByText(
        "2 unsaved changes, kept in this browser",
        {},
        { timeout: 3000 },
      ),
    ).toBeVisible();
    const draft = (await readDraft(DRAFT_KEY)) as PropertyDraft;
    await expect(draft.properties.SAMPLE_NAME).toEqual({
      dataType: "VARCHAR",
      base: "QD_B1_001",
      value: "QD_B1_001X",
    });
    await expect(draft.properties.MEASUREMENT_SETTINGS.input?.text).toBe(
      `${objectDetailMock.properties.MEASUREMENT_SETTINGS}x`,
    );

    await userEvent.type(
      canvas.getByLabelText(/^Measurement settings/),
      "{Backspace}",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(async () =>
      expect(await readDraft(DRAFT_KEY)).toBeUndefined(),
    );
  },
};

/** The form is locked until the user decides about the draft. */
export const DraftFound: Story = {
  args: { draftKey: DRAFT_KEY },
  beforeEach: withDraft(draftOf(sizeDraft)),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/^Unsaved changes from Feb 28, 2026/),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Edit" })).toBeNull();
  },
};

/** Restoring opens edit mode; saving sends the restored changes. */
export const DraftRestored: Story = {
  ...DraftFound,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    await expect(canvas.getByLabelText(/^Particle size/)).toHaveValue("5.1");
    await expect(canvas.getByText(/^1 unsaved change/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({
      PARTICLE_SIZE_NM: "5.1",
    });
    await waitFor(async () =>
      expect(await readDraft(DRAFT_KEY)).toBeUndefined(),
    );
  },
};

/** Discarding the draft leaves the stored values. */
export const DraftDiscarded: Story = {
  ...DraftFound,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Discard changes" }),
    );
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible();
    await expect(canvas.getByText("4.2")).toBeVisible();
    await waitFor(async () =>
      expect(await readDraft(DRAFT_KEY)).toBeUndefined(),
    );
  },
};

/** Restored input that does not parse blocks saving until it is corrected. */
export const DraftWithInvalidInput: Story = {
  args: { draftKey: DRAFT_KEY },
  beforeEach: withDraft(
    draftOf({
      QUALITY_SCORE: {
        dataType: "INTEGER",
        base: "92",
        value: "92",
        input: { text: "9x", error: NUMBER_ERRORS.integer },
      },
    }),
  ),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    const score = canvas.getByLabelText(/^Quality score/);
    await expect(score).toHaveValue("9x");
    await expect(canvas.getByText(NUMBER_ERRORS.integer)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).not.toHaveBeenCalled();

    // Corrected at once, without another invalid text in between.
    await userEvent.type(score, "{Backspace}");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({ QUALITY_SCORE: "9" });
  },
};

/**
 * Someone changed the same property in openBIS since: the restored value
 * stays next to the stored one, and the user picks.
 */
export const DraftConflict: Story = {
  args: { draftKey: DRAFT_KEY },
  beforeEach: withDraft(
    draftOf({
      ...sizeDraft,
      BATCH_NUMBER: {
        dataType: "VARCHAR",
        base: "BATCH_000",
        value: "BATCH_777",
      },
    }),
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(
      await canvas.findByText(/^Changed in openBIS since then: Batch number\./),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Restore" }));
    await expect(canvas.getByLabelText(/^Batch number/)).toHaveValue(
      "BATCH_777",
    );
    await expect(canvas.getByText(/^Changed in openBIS since:/)).toBeVisible();
  },
};

/** Taking the stored value settles the conflict; other changes stay. */
export const DraftConflictSettled: Story = {
  ...DraftConflict,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Use the openBIS value for Batch number",
      }),
    );
    await expect(canvas.getByLabelText(/^Batch number/)).toHaveValue(
      "BATCH_001",
    );
    await expect(canvas.queryByText(/^Changed in openBIS since:/)).toBeNull();
    await expect(canvas.getByText(/^1 unsaved change/)).toBeVisible();
  },
};

/** Properties that are gone or locked now are listed as text to copy. */
export const DraftNotRestorable: Story = {
  args: { draftKey: DRAFT_KEY },
  beforeEach: withDraft(
    draftOf({
      ...sizeDraft,
      REMOVED_NOTE: { dataType: "VARCHAR", base: null, value: "Lost text" },
    }),
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    // Still there after restoring.
    await expect(canvas.getByText("Not restored")).toBeVisible();
    await expect(canvas.getByText(/Lost text/)).toBeVisible();
  },
};

/** A new entity has a draft, too; its form is locked until the decision. */
export const DraftOfNewObject: Story = {
  args: {
    draftKey: DRAFT_KEY,
    properties: quantumDotValuesNew,
    initialMode: "edit",
  },
  beforeEach: withDraft(
    draftOf({
      SAMPLE_NAME: { dataType: "VARCHAR", base: null, value: "QD_NEW" },
    }),
  ),
  play: async ({ canvas, userEvent }) => {
    const restore = await canvas.findByRole("button", { name: "Restore" });
    await expect(canvas.getByLabelText(/^Sample name/)).toBeDisabled();
    await userEvent.click(restore);
    await expect(canvas.getByLabelText(/^Sample name/)).toHaveValue("QD_NEW");
    await expect(canvas.getByLabelText(/^Sample name/)).toBeEnabled();
  },
};

/** After 30 days a draft is deleted without asking. */
export const DraftExpired: Story = {
  args: { draftKey: DRAFT_KEY },
  beforeEach: withDraft(
    draftOf(
      sizeDraft,
      Date.parse("2026-03-01T12:00:00Z") - PROPERTY_DRAFT_MAX_AGE_MS - 1,
    ),
  ),
  play: async ({ canvas }) => {
    await waitFor(async () =>
      expect(await readDraft(DRAFT_KEY)).toBeUndefined(),
    );
    await expect(canvas.queryByText(/^Unsaved changes from/)).toBeNull();
  },
};
