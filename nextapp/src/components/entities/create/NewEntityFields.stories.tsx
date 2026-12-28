import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { EntitySaveResult } from "@/lib/entities/entityPatch";
import { findMockCollection } from "@/lib/mocks/mockCollection";
import { getNewObjectMock } from "@/lib/objects/newObjectProvider";
import { getNewProjectMock } from "@/lib/projects/newProjectProvider";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { toPlaceId } from "@/lib/utils/entityHref";
import { NewEntityFields } from "./NewEntityFields.client";

const collection = findMockCollection("QD_BATCH_001");
const newObject = getNewObjectMock({ typeCode: "XRD" });
const { spaces } = getNewProjectMock();
const chosen = { placeId: toPlaceId(collection), code: "" };

const onSave = fn(async (): Promise<EntitySaveResult> => ({ ok: true }));

const meta = {
  title: "Entities/Create/NewEntityFields",
  component: NewEntityFields,
  args: {
    kind: "OBJECT",
    places: newObject?.places ?? [],
    generatedCodePrefix: "XRD",
    initial: chosen,
    value: chosen,
    onChange: fn(),
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <EntityEditProvider initialMode="edit" saveLabel="Create" onSave={onSave}>
        <NewEntityFields {...args} value={value} onChange={setValue} />
      </EntityEditProvider>
    );
  },
} satisfies Meta<typeof NewEntityFields>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opened from a collection. The path tells places with the same name apart. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("/SPACE_ONE/QD_CHAR_2024/QD_BATCH_001"),
    ).toBeVisible();
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/** A place is found by any part of its name or path. */
export const ChoosePlace: Story = {
  args: {
    initial: { placeId: null, code: "" },
    value: { placeId: null, code: "" },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("combobox", { name: /^Project or collection/ }),
      "lab equip{Enter}",
    );
    await expect(canvas.getByText("/LAB/EQUIPMENT")).toBeVisible();
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
  },
};

/** On openBIS 20.10, a project and its collection can have the same permId. */
export const PlacesWithSamePermId: Story = {
  args: {
    places: (["PROJECT", "COLLECTION"] as const).map((kind) => ({
      kind,
      permId: collection.permId,
      code: "DEFAULT",
      identifier:
        kind === "PROJECT" ? "/DEFAULT/DEFAULT" : "/DEFAULT/DEFAULT/DEFAULT",
      name: null,
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("/DEFAULT/DEFAULT/DEFAULT")).toBeVisible();
    await userEvent.click(canvas.getByRole("combobox"));
    const [project] = await screen.findAllByRole("option");
    await userEvent.click(project);
    await expect(canvas.getByText("/DEFAULT/DEFAULT")).toBeVisible();
  },
};

/** Without a place nothing is sent. */
export const PlaceMissing: Story = {
  args: {
    initial: { placeId: null, code: "" },
    value: { placeId: null, code: "" },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await waitFor(() =>
      expect(
        canvas.getByText("Choose a project or collection"),
      ).toBeInTheDocument(),
    );
    await expect(onSave).not.toHaveBeenCalled();
    await waitFor(() => expect(canvas.getByRole("combobox")).toHaveFocus());
  },
};

/** openBIS stores codes in uppercase. */
export const CodeInUppercase: Story = {
  play: async ({ canvas, userEvent }) => {
    const code = canvas.getByRole("textbox", { name: "Code" });
    await userEvent.type(code, "xrd_a");
    await userEvent.tab();
    await expect(code).toHaveValue("XRD_A");
  },
};

/** A code openBIS would refuse is reported when the user leaves the field. */
export const CodeInvalid: Story = {
  play: async ({ canvas, userEvent }) => {
    const code = canvas.getByRole("textbox", { name: "Code" });
    await userEvent.type(code, "xrd 1");
    await expect(canvas.queryByText(/^Use only letters/)).toBeNull();
    await userEvent.tab();
    await expect(await canvas.findByText(/^Use only letters/)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "1 field needs attention" }),
    ).toBeVisible();
  },
};

/** The server refuses the code; the message goes away with the next change. */
export const CodeTaken: Story = {
  beforeEach: () => {
    onSave.mockResolvedValueOnce({
      ok: false,
      codeError: "There is already an object XRD1 in this project",
    });
  },
  play: async ({ canvas, userEvent }) => {
    const code = canvas.getByRole("textbox", { name: "Code" });
    await userEvent.type(code, "XRD1{Control>}s{/Control}");
    await expect(await canvas.findByText(/^There is already/)).toBeVisible();
    await waitFor(() => expect(code).toHaveFocus());
    await expect(canvas.queryByRole("alert")).toBeNull();
    await userEvent.type(code, "0");
    await expect(canvas.queryByText(/^There is already/)).toBeNull();
  },
};

/** Discarding goes back to the place at the start, and can be undone. */
export const DiscardAndUndo: Story = {
  play: async ({ canvas, userEvent }) => {
    const code = canvas.getByRole("textbox", { name: "Code" });
    await userEvent.type(code, "A1");
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(code).toHaveValue("");
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(code).toHaveValue("A1");
  },
};

/** openBIS generates no code for a project, so it is required. */
export const ProjectCodeMissing: Story = {
  args: {
    kind: "PROJECT",
    places: spaces,
    generatedCodePrefix: undefined,
    initial: { placeId: "/space/SPACE_ONE", code: "" },
    value: { placeId: "/space/SPACE_ONE", code: "" },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("combobox", { name: /^Space/ })).toHaveValue(
      "SPACE_ONE",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(await canvas.findByText("Required")).toBeVisible();
    await expect(onSave).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: /^Code/ })).toHaveFocus(),
    );
  },
};
