import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { mockOperatorLinks } from "@/lib/mocks/mockOperatorLinks";
import { OperatorLinks } from "./OperatorLinks";

const meta = {
  title: "Shared/OperatorInfo/OperatorLinks",
  component: OperatorLinks,
  args: { links: mockOperatorLinks },
} satisfies Meta<typeof OperatorLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Only what the operator has set is shown. */
export const One: Story = { args: { links: mockOperatorLinks.slice(0, 1) } };
