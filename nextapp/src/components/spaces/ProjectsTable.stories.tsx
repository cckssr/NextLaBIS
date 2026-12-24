import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { commonUsers } from "@/lib/mocks/commonUsers";
import { spaceOverviewMock } from "@/lib/mocks/mockSpace";
import type { SpaceOverview } from "@/lib/spaces/model";
import { ProjectsTable } from "./ProjectsTable.client";

type Project = SpaceOverview["projects"][number];

const projects = spaceOverviewMock[0].projects;
const allProjects = spaceOverviewMock.flatMap((overview) => overview.projects);

/** 30 rows built from every mock project, with unique codes. */
const manyProjects: Project[] = Array.from({ length: 30 }, (_, i) => {
  const base = allProjects[i % allProjects.length];
  return { ...base, code: `${base.code}_${String(i + 1).padStart(2, "0")}` };
});

const meta = {
  title: "Spaces/ProjectsTable",
  component: ProjectsTable,
  args: { projects },
} satisfies Meta<typeof ProjectsTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The code links to the page of the project. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "QD_CHAR_2024" }),
    ).toHaveAttribute("href", "/project/20240110090000001-6001");
  },
};

export const Empty: Story = {
  args: { projects: [] },
};

export const SingleProject: Story = {
  args: { projects: projects.slice(0, 1) },
};

export const ManyProjects: Story = {
  args: { projects: manyProjects },
};

export const LongText: Story = {
  args: {
    projects: [
      {
        ...projects[0],
        code: "VERY_LONG_PROJECT_CODE_FOR_QUANTUM_DOT_CHARACTERISATION_2024",
        description:
          "This description is intentionally long to check how the table handles overflowing cell content. ".repeat(
            4,
          ),
      },
      ...projects.slice(1),
    ],
  },
};

/** Missing description renders an empty cell; a user without a name falls back to the user ID. */
export const MissingOptionalFields: Story = {
  args: {
    projects: [
      { ...projects[0], description: null },
      { ...projects[1], description: undefined },
      {
        ...projects[2],
        registratedBy: {
          ...commonUsers.johnDoe,
          firstName: undefined,
          lastName: undefined,
        },
      },
    ],
  },
};

/** Typing into the search box filters rows by any column. */
export const SearchFiltersRows: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByPlaceholderText("Search projects..."),
      "laser",
    );
    await expect(canvas.getByText("LASER_SPEC")).toBeInTheDocument();
    await expect(canvas.queryByText("QD_CHAR_2024")).not.toBeInTheDocument();
  },
};

export const SearchWithoutMatches: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByPlaceholderText("Search projects..."),
      "no such project",
    );
    await expect(canvas.getByText("Nothing found")).toBeInTheDocument();
  },
};
