import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ActivitiesCard } from "./ActivitiesCard.server";

const meta = {
  title: "Dashboard/ActivitiesCard",
  component: ActivitiesCard,
} satisfies Meta<typeof ActivitiesCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Placeholder: the component is not implemented yet and renders nothing. */
export const Default: Story = {};
