import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { EntityCreationResult } from "@/lib/entities/newEntity";
import { getNewProjectMock } from "@/lib/projects/newProjectProvider";
import { NewDescribedEntityForm } from "./NewDescribedEntityForm.client";
import { NewEntityKindNav } from "./NewEntityKindNav.client";

const { spaces } = getNewProjectMock();

const meta = {
  title: "Entities/Create/NewDescribedEntityForm",
  component: NewDescribedEntityForm,
  args: {
    kind: "PROJECT",
    navigation: <NewEntityKindNav current="PROJECT" canCreateSpace />,
    hint: "A project groups the collections and objects of one topic.",
    places: spaces,
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: false,
      formError: "The space is frozen or does not exist.",
    })),
  },
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "600px" } },
  },
} satisfies Meta<typeof NewDescribedEntityForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** With a place to choose. */
export const Default: Story = {};

/** A space is in nothing, so it has only a code and a description. */
export const Space: Story = {
  args: {
    kind: "SPACE",
    navigation: null,
    hint: "A space holds projects.",
    places: undefined,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "New space" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("combobox")).toBeNull();
  },
};

/** openBIS refuses it for a reason that belongs to no field. */
export const Refused: Story = {
  args: { place: spaces[0] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: /^Code/ }), "A1");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("frozen");
  },
};
