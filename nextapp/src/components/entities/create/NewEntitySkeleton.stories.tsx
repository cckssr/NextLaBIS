import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { NewEntitySkeleton } from "./NewEntitySkeleton.server";

const meta = {
  title: "Entities/Create/NewEntitySkeleton",
  component: NewEntitySkeleton,
} satisfies Meta<typeof NewEntitySkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
