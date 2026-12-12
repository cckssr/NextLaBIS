import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ActivitiesOverviewCard } from "./ActivitiesOverviewCard.server";

const meta = {
  title: "Dashboard/ActivitiesOverviewCard",
  component: ActivitiesOverviewCard,
} satisfies Meta<typeof ActivitiesOverviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The card does not render activities yet (`activities` and
 * `maxActivityCount` are ignored), so the header with an empty list is its
 * only state.
 */
export const Default: Story = {};
