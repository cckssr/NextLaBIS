import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { expect, fn, screen } from "storybook/test";

import { qd_batch_001_objects } from "@/lib/mocks/mockCollectionObjects";
import { withMockName } from "@/lib/mocks/mockEntityProperties";
import { toRelatedObject } from "@/lib/objects/objectRelations";
import { RelatedObjectItem } from "./RelatedObjectItem.client";

const object = toRelatedObject(
  withMockName(qd_batch_001_objects[0]),
  "parents",
);

const meta = {
  title: "Entities/Relations/RelatedObjectItem",
  component: RelatedObjectItem,
  args: { object, onToggle: fn() },
  decorators: [
    (Story, { parameters }) => (
      <Box component="ul" m={0} p={0} w={parameters.width}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof RelatedObjectItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Linked already. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Remove ${object.code}` }),
    );
    await expect(args.onToggle).toHaveBeenCalledOnce();
  },
};

/** Will be linked on saving. */
export const Added: Story = { args: { change: "added" } };

/** Will be removed on saving; the button keeps it. */
export const Removed: Story = {
  args: { change: "removed" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: `Keep ${object.code}` }),
    ).toBeVisible();
  },
};

/** The other object is frozen, so openBIS keeps the link. */
export const Locked: Story = {
  args: { object: { ...object, locked: true } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: /^Cannot be removed/ }),
    ).toHaveFocus();
    await expect(await screen.findByRole("tooltip")).toBeInTheDocument();
  },
};

/** The object of the page is frozen: no link can be changed. */
export const WithoutButton: Story = {
  args: { onToggle: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** A long name wraps and never cuts off the button. */
export const LongText: Story = {
  args: {
    change: "removed",
    object: {
      ...object,
      code: "VERY_LONG_OBJECT_CODE_WITHOUT_A_PLACE_TO_BREAK_THE_LINE_0001",
      name: "Zinc oleate stock solution in octadecene, second flask of March",
    },
  },
  parameters: { width: 320 },
  play: async ({ canvas }) => {
    const { right } = canvas.getByRole("button").getBoundingClientRect();
    const item = canvas.getByRole("listitem").getBoundingClientRect();
    await expect(right).toBeLessThanOrEqual(item.right);
  },
};
