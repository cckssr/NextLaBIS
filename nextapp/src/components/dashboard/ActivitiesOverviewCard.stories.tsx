import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ActivitiesOverviewCard } from "./ActivitiesOverviewCard.server";

const meta = {
  title: "Dashboard/ActivitiesOverviewCard",
  component: ActivitiesOverviewCard,
} satisfies Meta<typeof ActivitiesOverviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The card renders no activities yet, so an empty list is its only state. */
export const Default: Story = {};
