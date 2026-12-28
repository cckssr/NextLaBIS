import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import type { SaveAnyEntity } from "@/lib/entities/entityRequests";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import {
  objectDetailAssignments,
  objectDetailFrozenMock,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import { mockComments } from "@/lib/mocks/mockComments";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "@/components/shared/EntityEdit/EntityEditButton.client";
import { EntityComments } from "../comments/EntityComments.client";
import {
  EntityPageEditProvider,
  type EntityPageEditProviderProps,
} from "./EntityPageEditProvider.client";

const meta = {
  title: "Entities/Page/EntityPageEditProvider",
  component: EntityPageEditProvider,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    entity: objectDetailMock,
    onSave: fn<SaveAnyEntity>(async () => ({ ok: true })),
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

/**
 * Sends the change with the value it started from, so that a change by someone
 * else is noticed, and then loads the page again.
 */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "_B");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("QD_B1_001_B")).toBeVisible();
    await expect(args.onSave).toHaveBeenCalledWith(
      "OBJECT",
      objectDetailMock.permId,
      {
        properties: { "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": "QD_B1_001_B" },
        before: { "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": "QD_B1_001" },
      },
    );
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
  },
};

/** The new version of the entity, as the page gets it after saving. */
function PageLoadedAgain({
  entity,
  onSave,
  children,
}: EntityPageEditProviderProps) {
  const [current, setCurrent] = useState<OpenbisEntity>(entity);
  return (
    <EntityPageEditProvider
      entity={current}
      onSave={async (...args) => {
        const result = await onSave!(...args);
        getRouter().refresh.mockImplementation(() =>
          setCurrent({
            ...current,
            modificationDate: new Date("2026-03-01T12:00:00Z"),
          }),
        );
        return result;
      }}
    >
      {children}
    </EntityPageEditProvider>
  );
}

/** The new version starts over, but keyboard users stay where they were. */
export const KeepsFocus: Story = {
  render: (args) => <PageLoadedAgain {...args} />,
  play: async ({ canvas, userEvent }) => {
    const before = canvas.getByRole("button", { name: "Edit" });
    await userEvent.click(before);
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "_B");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Edit" })).toHaveFocus(),
    );
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
  },
};

/** Someone else changed the same property: nothing was saved. */
export const Conflict: Story = {
  args: {
    onSave: fn<SaveAnyEntity>(async () => ({
      ok: false,
      propertyConflicts: { "QUANTUM_DOT_SAMPLE.SAMPLE_NAME": "QD_B1_001_X" },
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "_B");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText(/QD_B1_001_X/)).toBeVisible();
    await expect(getRouter().refresh).not.toHaveBeenCalled();
  },
};

export const Frozen: Story = {
  args: { entity: objectDetailFrozenMock },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Frozen in openBIS/)).toBeVisible();
  },
};

/** Adds a comment, whose version of the entity the page then loads. */
function PageWithComments({ entity, children }: EntityPageEditProviderProps) {
  const [current, setCurrent] = useState<OpenbisEntity>(entity);
  return (
    <EntityPageEditProvider entity={current}>
      {children}
      <EntityComments
        kind="OBJECT"
        permId={entity.permId}
        comments={mockComments}
        canAdd
        onAdd={async () => {
          const next = current.modificationDate.getTime() + 1000;
          getRouter().refresh.mockImplementation(() =>
            setCurrent({ ...current, modificationDate: new Date(next) }),
          );
          return { ok: true, modificationDate: next };
        }}
      />
    </EntityPageEditProvider>
  );
}

/** Comments do not start the edit mode over: unsaved changes stay. */
export const CommentWhileEditing: Story = {
  render: (args) => <PageWithComments {...args} />,
  beforeEach: () => sessionStorage.clear(),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText(/^Sample name/), "_B");
    const comment = canvas.getByRole("textbox", { name: "New comment" });
    for (const count of [1, 2]) {
      await userEvent.type(comment, "Refilled");
      await userEvent.click(
        canvas.getByRole("button", { name: "Add comment" }),
      );
      await waitFor(() =>
        expect(getRouter().refresh).toHaveBeenCalledTimes(count),
      );
      await waitFor(() => expect(comment).toHaveValue(""));
    }
    await expect(canvas.getByLabelText(/^Sample name/)).toHaveValue(
      "QD_B1_001_B",
    );
  },
};
