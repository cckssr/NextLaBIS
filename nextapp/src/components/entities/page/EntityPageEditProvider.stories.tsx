import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import {
  objectDetailAssignments,
  objectDetailFrozenMock,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityPageEditProvider } from "./EntityPageEditProvider.client";

const meta = {
  title: "Entities/Page/EntityPageEditProvider",
  component: EntityPageEditProvider,
  args: {
    entity: objectDetailMock,
    children: (
      <>
        <div>
          <EntityEditButton />
        </div>
        <EntityPropertyFields
          assignments={objectDetailAssignments}
          properties={objectDetailMock.properties}
          objects={mockReferenceObjects}
        />
      </>
    ),
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof EntityPageEditProvider>;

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
  args: { entity: objectDetailFrozenMock },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Frozen in openBIS/)).toBeVisible();
  },
};
