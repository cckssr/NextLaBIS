import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { deleteDraft } from "../../lib/drafts/draftStore";
import { qd_batch_001_objects } from "../../lib/mocks/mockCollectionObjects";
import {
  objectDetailAssignments,
  objectDetailFrozenMock,
  objectDetailMock,
} from "../../lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "../../lib/mocks/mockObjectReferences";
import { ObjectProperties } from "./ObjectProperties.client";

const overview = {
  object: objectDetailMock,
  assignments: objectDetailAssignments,
  referenceObjects: mockReferenceObjects,
  draftKey: "story:object-properties",
};

const meta = {
  title: "Objects/ObjectProperties",
  component: ObjectProperties,
  args: { overview },
  // Stories share one IndexedDB; none may find the draft of another.
  beforeEach: () => deleteDraft(overview.draftKey),
} satisfies Meta<typeof ObjectProperties>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Phase 1 mock accepts every change and stores nothing. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "_B");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("QD_B1_001_B")).toBeVisible();
  },
};

export const Frozen: Story = {
  args: { overview: { ...overview, object: objectDetailFrozenMock } },
};

/** An object whose type has no properties. */
export const NoProperties: Story = {
  args: {
    overview: {
      object: { ...qd_batch_001_objects[0], properties: {} },
      assignments: [],
      referenceObjects: [],
      draftKey: "story:object-properties-empty",
    },
  },
};
