import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { findMockCollection } from "@/lib/mocks/mockCollection";
import { withMockName } from "@/lib/mocks/mockEntityProperties";
import { NewObjectBackLink } from "./NewObjectBackLink.client";

const collection = withMockName(findMockCollection("QD_BATCH_001"));

const meta = {
  title: "Entities/Create/NewObjectBackLink",
  component: NewObjectBackLink,
  args: { entity: collection },
} satisfies Meta<typeof NewObjectBackLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shows the name. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: `Back to ${collection.name}` }),
    ).toHaveAttribute("href", `/collection/${collection.permId}`);
  },
};

/** Without a name, the code. */
export const NoName: Story = {
  args: { entity: { ...collection, name: null } },
};

/** A long name wraps. */
export const LongText: Story = {
  args: {
    entity: {
      ...collection,
      name: "Core-shell quantum dots with a graded alloy interface, second series with slower injection",
    },
  },
  decorators: [
    (Story) => (
      <Box w={280}>
        <Story />
      </Box>
    ),
  ],
};
