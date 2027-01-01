import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useMemo } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { ObjectSearchQuery } from "@/lib/objects/model";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { useEntityEditPart } from "@/components/shared/EntityEdit/entityEditContext";
import { ObjectLinkForm } from "./ObjectLinkForm.client";
import { OBJECT_SEARCH_TEXTS } from "./useObjectSearch";

const [object] = searchObjectsMock({ text: "QD_B1_001" });
const addParent = fn();
const NO_FIELDS: [] = [];

/** Stands for the section with the parents of the page. */
function ParentsPart() {
  const parents = useMemo(
    () => ({ excluded: new Set(["20240115093045002-5002"]), add: addParent }),
    [],
  );
  useEntityEditPart(
    { fields: NO_FIELDS, locked: false, backup: "none", parents },
    {
      prepare: () => ({}),
      applyResult: () => [],
      discard: () => () => {},
      focus: () => {},
      focusFirstError: () => false,
      focusField: () => {},
    },
  );
  return null;
}

const meta = {
  title: "Properties/Building blocks/ObjectLinkForm",
  component: ObjectLinkForm,
  args: {
    onInsert: fn(),
    onSearch: fn(async (query: ObjectSearchQuery) => searchObjectsMock(query)),
  },
  decorators: [
    (Story, { parameters }) =>
      parameters.withParents ? (
        <EntityEditProvider initialMode="edit" onSave={fn()}>
          <Box w={300}>
            <Story />
          </Box>
          <ParentsPart />
        </EntityEditProvider>
      ) : (
        <Box w={300}>
          <Story />
        </Box>
      ),
  ],
  beforeEach: () => void addParent.mockClear(),
} satisfies Meta<typeof ObjectLinkForm>;

export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

async function pick(
  { canvas, userEvent }: Pick<PlayContext, "canvas" | "userEvent">,
  code: string,
) {
  await userEvent.type(canvas.getByRole("combobox", { name: "Object" }), code);
  await userEvent.click(
    await canvas.findByRole("option", { name: new RegExp(`^${code}`) }),
  );
}

/** Where there are no parents, e.g. in the description of a project. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const insert = canvas.getByRole("button", { name: "Insert link" });
    await expect(insert).toBeDisabled();
    await expect(canvas.queryByRole("checkbox")).toBeNull();
    await pick({ canvas, userEvent }, "QD_B1_001");
    // Enter goes on without the mouse.
    await waitFor(() => expect(insert).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await expect(args.onInsert).toHaveBeenCalledWith(object);
  },
};

/** On the page of an object, nothing becomes a parent unless chosen. */
export const NotAsParent: Story = {
  parameters: { withParents: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("checkbox")).not.toBeChecked();
    await pick({ canvas, userEvent }, "QD_B1_001");
    await userEvent.click(canvas.getByRole("button", { name: "Insert link" }));
    await expect(args.onInsert).toHaveBeenCalledWith(object);
    await expect(addParent).not.toHaveBeenCalled();
  },
};

export const AsParent: Story = {
  parameters: { withParents: true },
  play: async ({ canvas, userEvent, args }) => {
    await pick({ canvas, userEvent }, "QD_B1_001");
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Also add as parent" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Insert link" }));
    await expect(addParent).toHaveBeenCalledWith(object);
    await expect(args.onInsert).toHaveBeenCalledWith(object);
  },
};

/** An object that is linked already can only be linked in the text. */
export const AlreadyLinked: Story = {
  parameters: { withParents: true },
  play: async ({ canvas, userEvent, args }) => {
    await pick({ canvas, userEvent }, "QD_B1_002");
    await expect(canvas.getByRole("checkbox")).toBeDisabled();
    await expect(canvas.getByText(/^Already linked/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Insert link" }));
    await expect(args.onInsert).toHaveBeenCalled();
    await expect(addParent).not.toHaveBeenCalled();
  },
};

export const NothingFound: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "no such object");
    await expect(
      await canvas.findByText(OBJECT_SEARCH_TEXTS.nothingFound),
    ).toBeVisible();
  },
};

export const SearchFailed: Story = {
  args: { onSearch: fn(() => Promise.reject(new Error("No connection"))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(
      await canvas.findByText(OBJECT_SEARCH_TEXTS.failed),
    ).toBeVisible();
  },
};
