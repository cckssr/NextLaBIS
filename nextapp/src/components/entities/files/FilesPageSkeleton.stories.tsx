import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { FilesPageSkeleton } from "./FilesPageSkeleton.server";

const meta = {
  title: "Entities/Files/FilesPageSkeleton",
  component: FilesPageSkeleton,
} satisfies Meta<typeof FilesPageSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
