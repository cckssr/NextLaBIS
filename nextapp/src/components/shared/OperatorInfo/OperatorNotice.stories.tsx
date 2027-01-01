import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { OperatorNotice } from "./OperatorNotice";

const meta = {
  title: "Shared/OperatorInfo/OperatorNotice",
  component: OperatorNotice,
  args: { message: "Test system: all data is deleted every Sunday." },
} satisfies Meta<typeof OperatorNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Dark: Story = { globals: { theme: "dark" } };

export const SeveralLines: Story = {
  args: {
    message:
      "Maintenance on Friday from 18:00 to 20:00.\nopenBIS and NextLaBIS are not available during this time. Unsaved changes stay in this browser.",
  },
};
