import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { spaceOverviewMock } from "../../lib/mocks/mockSpace";
import { Header } from "./Header.server";

const { space } = spaceOverviewMock[0];

const meta = {
  title: "Spaces/Header",
  component: Header,
  args: {
    spaceName: space.code,
    spaceDescription: space.description ?? undefined,
  },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Spaces without a description render an empty description line. */
export const WithoutDescription: Story = {
  args: { spaceDescription: undefined },
};

export const LongText: Story = {
  args: {
    spaceName: "QUANTUM_OPTICS_AND_PHOTONICS_RESEARCH_FACILITY_BUILDING_B",
    spaceDescription:
      "This description is intentionally long to check how the header wraps long space descriptions next to the action buttons. ".repeat(
        4,
      ),
  },
};

/** The Settings and Create New Project buttons are hidden below the `sm` breakpoint. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
