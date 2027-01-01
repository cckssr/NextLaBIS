import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import {
  getEntityTypeMock,
  getPropertyTypeMock,
  getPropertyTypesMock,
  getTypeChoicesMock,
} from "@/lib/masterdata/mockProvider";
import type { SaveTypeFields } from "@/lib/masterdata/typeFields";
import { TypeFieldEditor } from "./TypeFieldEditor.client";

const xrd = getEntityTypeMock("OBJECT", "XRD")!;
const [first, second] = xrd.assignments.map((a) => a.propertyType);

const meta = {
  title: "Settings/TypeFieldEditor",
  component: TypeFieldEditor,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    type: xrd,
    propertyTypes: getPropertyTypesMock(),
    canLimitValues: true,
    onSave: fn<SaveTypeFields>(async () => ({ ok: true })),
    onLoadPropertyType: fn(
      async (code: string) => getPropertyTypeMock(code)?.propertyType ?? null,
    ),
    onSearchObjects: fn(async () => []),
    onLoadChoices: async () => getTypeChoicesMock(),
    onCreatePropertyType: fn(async ({ code }) => ({ ok: true, code })),
  },
} satisfies Meta<typeof TypeFieldEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Order of the properties as the page shows it. */
const shownCodes = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll<HTMLElement>("[data-field]")].map(
    (row) => row.dataset.field,
  );

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
};

/** A limit that no value fits shows its error when the user leaves it. */
export const WrongValues: Story = {
  args: {
    type: {
      ...xrd,
      assignments: xrd.assignments.map((assignment) =>
        assignment.propertyType === first
          ? {
              ...assignment,
              propertyType: { ...first, dataType: "VARCHAR" as const },
              pattern: undefined,
              patternType: "NONE" as const,
            }
          : assignment,
      ),
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("combobox", {
        name: `Allowed values of ${first.label}`,
      }),
    );
    // No text is a range.
    await expect(screen.queryByRole("option", { name: "Ranges" })).toBeNull();
    await userEvent.click(
      await screen.findByRole("option", { name: "Values" }),
    );
    const values = canvas.getByLabelText(`Values of ${first.label}`);
    await userEvent.type(values, '"low"; "high"');
    await expect(values).toBeValid();
    await userEvent.tab();
    await waitFor(() => expect(values).toBeInvalid());
    await userEvent.clear(values);
    await userEvent.type(values, '"low", "high"');
    await expect(values).toBeValid();
  },
};

/** openBIS 20.10 knows neither unique values nor patterns. */
export const WithoutLimits: Story = {
  args: { canLimitValues: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Allowed values")).toBeNull();
  },
};

/** openBIS 7 refuses new mandatory properties in its own types. */
export const InternalType: Story = {
  args: {
    type: {
      ...xrd,
      isInternal: true,
      assignments: xrd.assignments.map((assignment, index) => ({
        ...assignment,
        mandatory: index === 0,
      })),
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("checkbox", { name: `${second.label} is mandatory` }),
    ).toBeDisabled();
    // One that already is can change, also back.
    const mandatory = canvas.getByRole("checkbox", {
      name: `${first.label} is mandatory`,
    });
    await userEvent.click(mandatory);
    await expect(mandatory).not.toBeChecked();
    await userEvent.click(mandatory);
    await expect(mandatory).toBeChecked();
  },
};

/** Nobody sees the datasets of this type, so its properties can only go. */
export const FilesType: Story = {
  args: {
    type: {
      ...xrd,
      kind: "DATASET",
      code: "FILES",
      isInternal: true,
      entityCount: 0,
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.queryByRole("button", { name: /^Add|^Move/ }),
    ).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: `Actions for ${first.label}` }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Remove from type" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith(
      "DATASET",
      "FILES",
      expect.objectContaining({
        fields: expect.not.arrayContaining([
          expect.objectContaining({ code: first.code }),
        ]),
      }),
    );
  },
};

/** The arrow keys on the handle move a property, and the focus goes with it. */
export const Reorder: Story = {
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    canvas.getByRole("button", { name: `Move ${first.label}` }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(shownCodes(canvasElement).slice(0, 2)).toEqual([
      second.code,
      first.code,
    ]);
    await expect(
      canvas.getByRole("button", { name: `Move ${first.label}` }),
    ).toHaveFocus();
    await expect(
      canvas.getByText(new RegExp(`^${first.label} is number 2 of`)),
    ).toBeInTheDocument();
    await expect(canvas.getByText(/^1 unsaved change/)).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith(
      "OBJECT",
      "XRD",
      expect.objectContaining({
        fields: expect.arrayContaining([
          expect.objectContaining({ code: first.code }),
        ]),
      }),
    );
  },
};

/** A removed property stays in the list until the change is saved. */
export const Remove: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Actions for ${first.label}` }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Remove from type" }),
    );
    await expect(canvas.getByText("Removed when you save")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: `Undo removal of ${first.label}` }),
    );
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

export const AddProperty: Story = {
  args: {
    type: {
      ...xrd,
      assignments: xrd.assignments.filter((a) => a.propertyType !== first),
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getAllByRole("button", { name: /^Add property to/ })[0],
    );
    await userEvent.type(
      await screen.findByLabelText("Find a property type"),
      first.code,
    );
    await userEvent.click(
      await screen.findByRole("option", { name: new RegExp(first.code) }),
    );
    await expect(await canvas.findByText("New")).toBeVisible();
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: `Move ${first.label}` }),
      ).toHaveFocus(),
    );
  },
};

/** Two sections cannot have one name, and openBIS keeps none without properties. */
export const AddSection: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add section" }));
    const name = canvas.getByDisplayValue("New section");
    await expect(name).toHaveFocus();
    await expect(
      canvas.getByText("openBIS keeps a section only with properties in it."),
    ).toBeVisible();
    await userEvent.clear(name);
    await expect(canvas.getByText("Enter a name")).toBeVisible();
  },
};

/** openBIS refuses every change of its own properties but their order. */
export const InternalProperty: Story = {
  args: {
    type: {
      ...xrd,
      assignments: xrd.assignments.map((assignment, index) => ({
        ...assignment,
        managedInternally: index === 0,
      })),
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Internal")).toBeVisible();
    await expect(
      canvas.getByRole("checkbox", { name: `${first.label} is mandatory` }),
    ).toBeDisabled();
  },
};

/** openBIS tells only when it saves which entities have a value. */
export const ConfirmLostValues: Story = {
  args: {
    onSave: fn<SaveTypeFields>(async (_kind, _code, { answers }) =>
      answers.deleteValuesOf.length > 0
        ? { ok: true }
        : {
            ok: false,
            questions: {
              valuesToDelete: { [first.code]: 12 },
              missingValues: {},
            },
          },
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Actions for ${first.label}` }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Remove from type" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("dialog");
    await expect(within(dialog).getByText(/in 12 objects/)).toBeVisible();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete values and save" }),
    );
    await expect(args.onSave).toHaveBeenLastCalledWith(
      "OBJECT",
      "XRD",
      expect.objectContaining({
        answers: {
          initialValues: {},
          deleteValuesOf: [first.code],
          ignoresTrash: false,
        },
      }),
    );
  },
};

/** The error is at the property; the bar leads to it. */
export const Refused: Story = {
  args: {
    onSave: fn<SaveTypeFields>(async () => ({
      ok: false,
      fieldErrors: {
        [second.code]:
          'An entity has the value "12", which does not fit the new pattern',
      },
    })),
  },
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", {
      name: `Allowed values of ${second.label}`,
    });
    await userEvent.click(select);
    await userEvent.click(
      await screen.findByRole("option", { name: "Ranges" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByText("Enter a value")).toBeVisible();

    await userEvent.type(
      canvas.getByLabelText(`Ranges of ${second.label}`),
      "1-10",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await canvas.findByText(/^An entity has the value/),
    ).toBeVisible();
  },
};

export const WithoutProperties: Story = {
  args: { type: { ...xrd, assignments: [] } },
};

/** What openBIS would refuse or accept without a word shows at the property. */
export const Warnings: Story = {
  args: { type: { ...xrd, entityCount: 3 } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: `${first.label} is unique` }),
    );
    await expect(
      canvas.getByText(/^openBIS can change “Unique”/),
    ).toBeVisible();
  },
};

/** The table scrolls sideways; the buttons of a section stay in sight. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    const [add] = canvas.getAllByRole("button", { name: /^Add property to/ });
    await expect(add.getBoundingClientRect().right).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  },
};

/** A missing property type can be created without leaving the page. */
export const CreatePropertyType: Story = {
  args: {
    onLoadPropertyType: fn(async (code: string) => ({
      code,
      label: "Color",
      dataType: "VARCHAR" as const,
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getAllByRole("button", { name: /^Add property to/ })[0],
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "New property type" }),
    );
    await userEvent.type(await screen.findByLabelText(/^Label/), "Color");
    await userEvent.type(screen.getByLabelText(/^Description/), "By eye");
    await userEvent.click(
      screen.getByRole("button", { name: "Create property type" }),
    );
    await expect(
      await canvas.findByRole("button", { name: "Move Color" }),
    ).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};
