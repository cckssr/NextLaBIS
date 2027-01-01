import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, screen, waitFor } from "storybook/test";

import { DRAFT_MAX_AGE_MS } from "@/lib/drafts/draftAge";
import { deleteDraft, readDraft, writeDraft } from "@/lib/drafts/draftStore";
import {
  manyPropertiesMock,
  objectDetailAssignments,
  objectDetailInvalidMock,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import {
  propertyEdgeCaseValues,
  quantumDotValuesNew,
  quantumDotValuesPartial,
} from "@/lib/mocks/mockPropertyTypes";
import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { MockObjectType } from "@/lib/mocks/objectTypes/MockObjectType";
import { elnEntry2010Type } from "@/lib/mocks/objectTypes/elnEntry2010";
import { electricalCharacterizationType } from "@/lib/mocks/objectTypes/electricalCharacterization";
import { instrumentsType } from "@/lib/mocks/objectTypes/instruments";
import { magnetometryType } from "@/lib/mocks/objectTypes/magnetometry";
import { microscopyType } from "@/lib/mocks/objectTypes/microscopy";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import { opticalSpectroscopyType } from "@/lib/mocks/objectTypes/opticalSpectroscopy";
import { referenceSampleType } from "@/lib/mocks/objectTypes/referenceSample";
import { scintillationType } from "@/lib/mocks/objectTypes/scintillation";
import { tensileTestType } from "@/lib/mocks/objectTypes/tensileTest";
import { thermalAnalysisType } from "@/lib/mocks/objectTypes/thermalAnalysis";
import { thermographyType } from "@/lib/mocks/objectTypes/thermography";
import { xrayDiffractionType } from "@/lib/mocks/objectTypes/xrayDiffraction";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { NUMBER_ERRORS } from "@/lib/properties/format/numberFormat";
import {
  PROPERTY_DRAFT_VERSION,
  type PropertyDraft,
  type PropertyDraftEntries,
} from "@/lib/properties/form/propertyDraft";
import { PROPERTY_LOCK_TEXT } from "@/lib/properties/form/propertyAccess";
import type { PropertySaveResult } from "@/lib/properties/form/propertySave";
import { ENTITY_EDIT_ERRORS } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { EntityPropertyForm } from "./EntityPropertyForm.client";
import { PROPERTY_FORM_ERRORS } from "./usePropertyForm";

const saveSucceeds = async (): Promise<PropertySaveResult> => ({ ok: true });

const meta = {
  title: "Properties/Form/EntityPropertyForm",
  component: EntityPropertyForm,
  args: {
    assignments: objectDetailAssignments,
    properties: objectDetailMock.properties,
    objects: mockReferenceObjects,
    onSearchObjects: async (query) => searchObjectsMock(query),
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
    const headings = canvas
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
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
 * Every data type as an input. Computed and spreadsheet properties are
 * read-only; the legacy material is hidden in edit forms
 * (`showInEditView = false`).
 */
export const Edit: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByLabelText(/^Sample name/)).toHaveValue(
      "QD_B1_001",
    );
    await expect(
      canvasElement.querySelector(
        '[data-property="QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL"]',
      ),
    ).toBeNull();
    const locked = [
      ["QUANTUM_DOT_SAMPLE.BAND_GAP_EV", PROPERTY_LOCK_TEXT.computed],
      ["QUANTUM_DOT_SAMPLE.SPECTRUM_TABLE", PROPERTY_LOCK_TEXT.unsupported],
    ];
    for (const [code, reason] of locked) {
      const field = canvasElement.querySelector(`[data-property="${code}"]`);
      await expect(field).toHaveTextContent(`Not editable: ${reason}`);
      await expect(field?.querySelector("input, textarea")).toBeNull();
    }
  },
};

/** Text of an array that does not parse stays when another field changes. */
export const KeepsInvalidArray: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent }) => {
    const peaks = canvas.getByLabelText(/^Absorption peaks/);
    await userEvent.type(peaks, "; 6x");
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "!");
    await expect(peaks).toHaveValue("412.5; 587.1; 6x");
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
      "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": "5.1",
      "QUANTUM_DOT_SAMPLE.TEM_OPERATOR": null,
    });
    const edit = await canvas.findByRole("button", { name: "Edit" });
    await waitFor(() => expect(edit).toHaveFocus());
    await expect(canvas.getByText("5.1")).toBeVisible();

    // The saved values are the new starting point.
    await userEvent.click(edit);
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/** Without a change there is nothing to save, only edit mode to leave. */
export const SaveWithoutChanges: Story = {
  args: { initialMode: "view" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(
      await canvas.findByRole("button", { name: "Edit" }),
    ).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** A changed field is marked, names the old value, and can go back to it. */
export const ChangedField: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent }) => {
    const batch = canvas.getByLabelText(/^Batch number/);
    await userEvent.type(batch, "2");
    await expect(canvas.getByText(/^Was/)).toHaveTextContent("Was: BATCH_001");
    // Tab leads to the next field, not to the button.
    await userEvent.tab();
    await expect(document.activeElement).not.toHaveTextContent("Reset");

    await userEvent.click(
      canvas.getByRole("button", { name: "Reset Batch number" }),
    );
    const reset = canvas.getByLabelText(/^Batch number/);
    await expect(reset).toHaveValue("BATCH_001");
    await waitFor(() => expect(reset).toHaveFocus());
    await expect(canvas.queryByText(/^Was/)).toBeNull();
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/** The bar counts an error as soon as its field shows it, and leads there. */
export const ErrorsInBar: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByLabelText(/^Sample name/);
    const score = canvas.getByLabelText(/^Quality score/);
    await userEvent.clear(name);
    await userEvent.type(score, "x");
    // Still typing in the second one.
    await userEvent.click(
      await canvas.findByRole("button", { name: "1 field needs attention" }),
    );
    await expect(name).toHaveFocus();
    await userEvent.click(
      await canvas.findByRole("button", { name: "2 fields need attention" }),
    );
    await expect(score).toHaveFocus();
    await expect(
      canvas.getByRole("button", { name: "2 unsaved changes" }),
    ).toBeVisible();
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

/** Emptying a mandatory property shows the error when leaving the field. */
export const MandatoryEmptied: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByLabelText(/^Sample name/);
    await userEvent.clear(name);
    await expect(canvas.queryByText(PROPERTY_FORM_ERRORS.required)).toBeNull();
    await userEvent.tab();
    await expect(
      await canvas.findByText(PROPERTY_FORM_ERRORS.required),
    ).toBeVisible();
    await expect(name).toHaveAccessibleDescription(
      PROPERTY_FORM_ERRORS.required,
    );

    // It goes away as soon as there is a value again.
    await userEvent.type(name, "Q");
    await expect(canvas.queryByText(PROPERTY_FORM_ERRORS.required)).toBeNull();
  },
};

/** The same for a mandatory property that was never set. */
export const MandatorySkipped: Story = {
  args: { properties: quantumDotValuesNew, initialMode: "edit" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText(/^Sample name/));
    await userEvent.tab();
    // Only the field that was left, not the ones still ahead.
    await expect(
      await canvas.findAllByText(PROPERTY_FORM_ERRORS.required),
    ).toHaveLength(1);
  },
};

/** Opening the calendar of a date does not leave its field. */
export const MandatoryDateFromCalendar: Story = {
  args: {
    assignments: xrayDiffractionType.assignments,
    properties: {},
    initialMode: "edit",
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const field = canvasElement.querySelector<HTMLElement>(
      '[data-property="XRD.MEASUREMENT_DATE"]',
    )!;
    const input = canvas.getByLabelText(/^Measurement date/);
    await userEvent.click(input);
    await userEvent.click(field.querySelector("button[aria-haspopup]")!);
    const calendar = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(calendar).toContainElement(document.activeElement as HTMLElement),
    );
    await expect(field).not.toHaveTextContent(PROPERTY_FORM_ERRORS.required);

    await userEvent.keyboard("{Escape}");
    await userEvent.click(input);
    await userEvent.tab({ shift: true });
    await waitFor(() =>
      expect(field).toHaveTextContent(PROPERTY_FORM_ERRORS.required),
    );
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
      "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "BATCH_001B",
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
 * Collapsing a section loses nothing: its changes are still saved, and the
 * links of the bar open it.
 */
export const CollapsedSection: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    const toggle = canvas.getByRole("button", { name: "General" });
    const score = canvas.getByLabelText(/^Quality score/);
    await userEvent.clear(score);
    await userEvent.type(score, "x");
    await userEvent.click(toggle);
    await expect(score).not.toBeVisible();

    await userEvent.click(await canvas.findByText("1 field needs attention"));
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(score).toHaveFocus();

    await userEvent.clear(score);
    await userEvent.type(score, "93");
    await userEvent.click(toggle);
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "93",
    });
  },
};

/** *Undo* after discarding brings back all input, also what does not parse. */
export const UndoDiscard: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const size = canvas.getByLabelText(/^Particle size/);
    await userEvent.clear(size);
    await userEvent.type(size, "5.1");
    const score = canvas.getByLabelText(/^Quality score/);
    await userEvent.clear(score);
    await userEvent.type(score, "abc");
    await userEvent.tab();
    await expect(canvas.getByText(NUMBER_ERRORS.integer)).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(canvas.getByLabelText(/^Particle size/)).toHaveValue("5.1");
    await expect(canvas.getByLabelText(/^Quality score/)).toHaveValue("abc");
    await expect(canvas.getByText(NUMBER_ERRORS.integer)).toBeVisible();
    await expect(canvas.getByText("1 field needs attention")).toBeVisible();
    await expect(canvas.getByText(/^2 unsaved changes/)).toBeVisible();
  },
};

/**
 * openBIS rejects the change: errors show at their field, everything that
 * has no input (here a computed property) above the buttons.
 */
export const ServerErrors: Story = {
  args: {
    initialMode: "edit",
    onSave: fn(async (): Promise<PropertySaveResult> => ({
      ok: false,
      formError: "Validation script: expiry must be after synthesis.",
      propertyErrors: {
        "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "Must be unique.",
        "QUANTUM_DOT_SAMPLE.BAND_GAP_EV": "Script failed.",
      },
    })),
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

/**
 * Someone else changed a property while it was edited: both values are
 * shown, and saving again overwrites the one in openBIS.
 */
export const SaveConflict: Story = {
  args: { initialMode: "edit", onSave: fn() },
  beforeEach: ({ args }) => {
    mocked(args.onSave)
      .mockResolvedValue({ ok: true })
      .mockResolvedValueOnce({
        ok: false,
        propertyConflicts: { "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "BATCH_009" },
      });
  },
  play: async ({ canvas, userEvent, args }) => {
    const batch = canvas.getByLabelText(/^Batch number/);
    await userEvent.type(batch, "2");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      PROPERTY_FORM_ERRORS.conflict,
    );
    await expect(batch).toHaveValue("BATCH_0012");
    await expect(canvas.getByText("BATCH_009")).toBeVisible();
    await waitFor(() => expect(batch).toHaveFocus());

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledTimes(2);
    await expect(args.onSave).toHaveBeenLastCalledWith({
      "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": "BATCH_0012",
    });
    await expect(
      await canvas.findByRole("button", { name: "Edit" }),
    ).toBeVisible();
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
      ENTITY_EDIT_ERRORS.saveFailed,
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

/**
 * All fields start at one of a few equal columns, so their edges line up across
 * sections. The number of columns follows the width of the form, not of the
 * window.
 */
export const Columns: Story = {
  args: { initialMode: "edit" },
  decorators: [
    (Story) => (
      <Box data-testid="container">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    const container = canvas.getByTestId("container");
    const lefts = () =>
      new Set(
        [...canvasElement.querySelectorAll("[data-property]")].map((field) =>
          Math.round(field.getBoundingClientRect().left),
        ),
      ).size;
    for (const [width, columns] of [
      [360, 1],
      [600, 2],
      [936, 3],
      [1225, 4],
      [1900, 4],
    ]) {
      container.style.width = `${width}px`;
      await expect(lefts()).toBe(columns);
    }
    container.style.width = "";
  },
};

/** In a panel: one column, whatever the window's width is. */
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

/** [NarrowContainer](?path=/story/properties-form-entitypropertyform--narrow-container) in view mode. */
export const NarrowContainerInView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, initialMode: "view" },
};

/**
 * Inputs line up below the label with the most lines, and the info icon stays
 * with the last word of its label.
 */
export const LabelWithTwoLines: Story = {
  args: { initialMode: "edit" },
  decorators: [
    (Story) => (
      <Box w={2 * PROPERTY_FIELD_MIN_WIDTH + 16}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const label = canvas.getByText(/^Photoluminescence quantum yield/);
    const single = canvas.getByText(/^Carrier mobility/);
    await expect(label.offsetHeight).toBeGreaterThan(single.offsetHeight);
    await expect(
      canvas.getByLabelText(/^Photoluminescence/).getBoundingClientRect().top,
    ).toBe(
      canvas.getByLabelText(/^Carrier mobility/).getBoundingClientRect().top,
    );
    const icon = canvas
      .getByRole("button", { name: /^About Photoluminescence/ })
      .getBoundingClientRect();
    const lastLine = [...label.getClientRects()].at(-1);
    await expect(icon.left - (lastLine?.right ?? 0)).toBeLessThan(8);
    await expect(icon.top).toBeGreaterThanOrEqual((lastLine?.top ?? 0) - 4);
  },
};

/** 104 properties: typing only renders the edited field. */
export const ManyProperties: Story = {
  args: { ...manyPropertiesMock, initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Sample name 4/), "X");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledOnce();
    await expect(args.onSave).toHaveBeenCalledWith({
      "QUANTUM_DOT_SAMPLE.SAMPLE_NAME_4": "QD_B1_001X",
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
  "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": {
    dataType: "REAL",
    base: "4.2",
    value: "5.1",
  },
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
    await expect(draft.properties["QUANTUM_DOT_SAMPLE.SAMPLE_NAME"]).toEqual({
      dataType: "VARCHAR",
      base: "QD_B1_001",
      value: "QD_B1_001X",
    });
    await expect(
      draft.properties["QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS"].input?.text,
    ).toBe(
      `${objectDetailMock.properties["QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS"]}x`,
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
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeDisabled();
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
      "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM": "5.1",
    });
    await waitFor(async () =>
      expect(await readDraft(DRAFT_KEY)).toBeUndefined(),
    );
  },
};

const [pickedObject] = searchObjectsMock({ text: "PRECURSOR_019" });

/** The entity does not know an object the user has just found. */
export const ObjectPicked: Story = {
  args: {
    properties: {
      ...objectDetailMock.properties,
      "QUANTUM_DOT_SAMPLE.PRECURSOR": null,
    },
    objects: [],
    initialMode: "edit",
  },
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole("combobox", { name: /^Precursor/ });
    await userEvent.type(field, "PRECURSOR_019{Enter}");
    await waitFor(() =>
      expect(canvas.getByText("1 unsaved change")).toBeVisible(),
    );
    await expect(field).toHaveValue("PRECURSOR_019");
    await expect(canvas.queryByText(/Object not found/)).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({
      "QUANTUM_DOT_SAMPLE.PRECURSOR": pickedObject.permId,
    });
    await expect(
      await canvas.findByRole("link", { name: "PRECURSOR_019" }),
    ).toBeVisible();
  },
};

/** A draft with a wrong entry of a multi-value property goes on there. */
export const DraftWithWrongEntry: Story = {
  args: {
    assignments: xrayDiffractionType.assignments,
    properties: xrayDiffractionType.values.QD_MO_XRD_001,
    draftKey: DRAFT_KEY,
  },
  beforeEach: withDraft(
    draftOf({
      "XRD.OBSERVED_REFLECTIONS_HKL": {
        dataType: "ARRAY_INTEGER",
        multiValue: true,
        base:
          xrayDiffractionType.values.QD_MO_XRD_001[
            "XRD.OBSERVED_REFLECTIONS_HKL"
          ] ?? null,
        value: null,
        input: { text: "1; 1; 1\n2; x", error: "Entry 2: …" },
      },
    }),
  ),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    const list = await canvas.findByRole("group", {
      name: "Observed reflections (hkl)",
    });
    const [, wrong] = list.querySelectorAll("textarea:not([aria-hidden])");
    await expect(wrong).toHaveValue("2; x");
    await expect(wrong).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(wrong, "{Backspace}2; 0");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith({
      "XRD.OBSERVED_REFLECTIONS_HKL": [
        ["1", "1", "1"],
        ["2", "2", "0"],
      ],
    });
  },
};

/** The draft keeps the object as well, so it needs no search. */
export const DraftWithPickedObject: Story = {
  args: { ...ObjectPicked.args, initialMode: "view", draftKey: DRAFT_KEY },
  beforeEach: withDraft(
    draftOf({
      "QUANTUM_DOT_SAMPLE.PRECURSOR": {
        dataType: "OBJECT",
        base: null,
        value: pickedObject.permId,
        objects: [pickedObject],
      },
    }),
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore" }),
    );
    await expect(
      canvas.getByRole("combobox", { name: /^Precursor/ }),
    ).toHaveValue("PRECURSOR_019");
    await expect(canvas.queryByText(/Object not found/)).toBeNull();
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
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": {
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
    await expect(args.onSave).toHaveBeenCalledWith({
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE": "9",
    });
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
      "QUANTUM_DOT_SAMPLE.BATCH_NUMBER": {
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
        name: "Use this value for Batch number",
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
      "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": {
        dataType: "VARCHAR",
        base: null,
        value: "QD_NEW",
      },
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
      Date.parse("2026-03-01T12:00:00Z") - DRAFT_MAX_AGE_MS - 1,
    ),
  ),
  play: async ({ canvas }) => {
    await waitFor(async () =>
      expect(await readDraft(DRAFT_KEY)).toBeUndefined(),
    );
    await expect(canvas.queryByText(/^Unsaved changes from/)).toBeNull();
  },
};

/**
 * Stories of the mock object types from `lib/mocks/objectTypes/`: one field
 * of physics each, with the fully filled object of the type.
 */
function objectTypeStory(
  type: MockObjectType,
  initialMode: "view" | "edit",
): Story {
  const [, properties] =
    Object.entries(type.values).find(([, values]) =>
      type.assignments.every((a) => values[a.propertyType.code] !== undefined),
    ) ?? Object.entries(type.values)[0];
  const shown = type.assignments.filter(
    (a) => initialMode === "view" || a.showInEditView,
  );
  return {
    name: `${type.field} (${initialMode})`,
    args: {
      assignments: type.assignments,
      properties,
      objects: allMockReferenceObjects,
      initialMode,
    },
    play: async ({ canvasElement }) => {
      await expect(
        canvasElement.querySelectorAll("[data-property]"),
      ).toHaveLength(shown.length);
    },
  };
}

/** Optics: UV-Vis, PL at 4 K, Raman; multi-value detectors, spreadsheet. */
export const OpticalSpectroscopy = objectTypeStory(
  opticalSpectroscopyType,
  "view",
);
export const OpticalSpectroscopyEdit = objectTypeStory(
  opticalSpectroscopyType,
  "edit",
);
/** Solid-state electronics: RANGES pattern, computed mobility, 1.0E-9 A. */
export const ElectricalCharacterization = objectTypeStory(
  electricalCharacterizationType,
  "view",
);
export const ElectricalCharacterizationEdit = objectTypeStory(
  electricalCharacterizationType,
  "edit",
);
/** Microscopy: 28 imaging modes, multi-value keywords, raw XML. */
export const Microscopy = objectTypeStory(microscopyType, "view");
export const MicroscopyEdit = objectTypeStory(microscopyType, "edit");
/** Crystallography: XML with schema, managed property, Miller indices. */
export const XrayDiffraction = objectTypeStory(xrayDiffractionType, "view");
export const XrayDiffractionEdit = objectTypeStory(xrayDiffractionType, "edit");
/** Thermal analysis: VALUES pattern, JSON program, Word Processor HTML. */
export const ThermalAnalysis = objectTypeStory(thermalAnalysisType, "view");
export const ThermalAnalysisEdit = objectTypeStory(thermalAnalysisType, "edit");
/** Mechanics (after bam-masterdata): bilingual descriptions, linked objects. */
export const TensileTest = objectTypeStory(tensileTestType, "view");
export const TensileTestEdit = objectTypeStory(tensileTestType, "edit");
/** Magnetism: SQUID on Mn-doped QDs, multi-value OBJECT, many mandatory. */
export const Magnetometry = objectTypeStory(magnetometryType, "view");
export const MagnetometryEdit = objectTypeStory(magnetometryType, "edit");
/** Radiation detection: unofficial sources, internally managed barcode. */
export const Scintillation = objectTypeStory(scintillationType, "view");
export const ScintillationEdit = objectTypeStory(scintillationType, "edit");
/**
 * IR thermography (after bam-masterdata): properties without and with an
 * empty section; the ftp:// link is valid in openBIS but our codec rejects it.
 */
export const Thermography = objectTypeStory(thermographyType, "view");
export const ThermographyEdit = objectTypeStory(thermographyType, "edit");
/** Reference material: unique lot, CAS PATTERN, hidden internal XML. */
export const ReferenceSample = objectTypeStory(referenceSampleType, "view");
export const ReferenceSampleEdit = objectTypeStory(referenceSampleType, "edit");
/** Instruments as reference targets: unique serial number, calibration dates. */
export const Instrument = objectTypeStory(instrumentsType, "view");
export const InstrumentEdit = objectTypeStory(instrumentsType, "edit");
/**
 * Data from an openBIS 20.10 instance: `$`-prefixed internal codes next to
 * the lab's own `NAME`, a legacy MATERIAL reference, no JSON or arrays.
 */
export const ElnEntry2010 = objectTypeStory(elnEntry2010Type, "view");
export const ElnEntry2010Edit = objectTypeStory(elnEntry2010Type, "edit");
