import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { spaceOverviewMock } from "../../lib/mocks/mockSpace";
import { formatUserName } from "../../lib/utils/userFunctions";
import { MetadataPanel } from "./MetadataPanel.server";

const { space, projects } = spaceOverviewMock[0];

const meta = {
  title: "Spaces/MetadataPanel",
  component: MetadataPanel,
  args: {
    registratedBy: formatUserName(space.registratedBy),
    registrationDate: space.registrationDate,
    modificationDate: space.modificationDate,
    numberOfProjects: projects.length,
  },
} satisfies Meta<typeof MetadataPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoProjects: Story = {
  args: { numberOfProjects: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("0 projects")).toBeVisible();
  },
};

/** Reproduces issue #601: one project read "1 projects". */
export const SingleProject: Story = {
  args: { numberOfProjects: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 project")).toBeVisible();
  },
};

export const ManyProjects: Story = {
  args: { numberOfProjects: 1250 },
};

export const LongUserName: Story = {
  args: {
    registratedBy:
      "Prof. Dr. Maximiliane Alexandra von Hohenzollern-Sigmaringen",
  },
};

/** Metadata items stack in two columns (sm) or one column (xs) on small screens. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
