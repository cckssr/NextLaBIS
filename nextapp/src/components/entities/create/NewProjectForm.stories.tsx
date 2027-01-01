import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { EntityCreationResult } from "@/lib/entities/newEntity";
import { permId } from "@/lib/mocks/entityBuilders";
import { getNewProjectMock } from "@/lib/projects/newProjectProvider";
import { NewProjectForm } from "./NewProjectForm.client";

const CREATED = {
  permId: permId("20260301120000000-900001"),
  code: "ALD_2026",
};

const meta = {
  title: "Entities/Create/NewProjectForm",
  component: NewProjectForm,
  args: {
    newProject: getNewProjectMock("/space/NANO_LAB"),
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: true,
      ...CREATED,
    })),
  },
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "600px" } },
  },
} satisfies Meta<typeof NewProjectForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opened from a space. Creates the project and opens its page. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole("link", { name: "Back to NANO_LAB" }),
    ).toBeVisible();
    await userEvent.type(
      canvas.getByRole("textbox", { name: /^Code/ }),
      "ald_2026",
    );
    await userEvent.click(
      await canvas.findByRole(
        "textbox",
        { name: "Description" },
        { timeout: 5000 },
      ),
    );
    await userEvent.keyboard("Oxide films");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledWith({
      placeId: "/space/NANO_LAB",
      code: "ALD_2026",
      description: "<p>Oxide films</p>",
    });
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith(
        `/project/${CREATED.permId}`,
      ),
    );
    await waitFor(() =>
      expect(screen.getByText("ALD_2026 created")).toBeVisible(),
    );
  },
};

/** Opened from the main navigation. Without space and code nothing is sent. */
export const NothingEntered: Story = {
  args: { newProject: getNewProjectMock(), canCreateSpace: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("link", { name: "Space" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(await canvas.findByText("Choose a space")).toBeVisible();
    await expect(canvas.getByText("Required")).toBeVisible();
    await expect(args.onCreate).not.toHaveBeenCalled();
  },
};

/** The code is taken: everything typed stays, and the error is at the field. */
export const CodeTaken: Story = {
  args: {
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: false,
      codeError: "There is already a project THINFILM_ALD in this space",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    const code = canvas.getByRole("textbox", { name: /^Code/ });
    await userEvent.type(code, "THINFILM_ALD{Control>}s{/Control}");
    await expect(await canvas.findByText(/^There is already/)).toBeVisible();
    await expect(code).toHaveValue("THINFILM_ALD");
    await expect(getRouter().push).not.toHaveBeenCalled();
  },
};

/** openBIS refuses it for a reason that belongs to no field. */
export const Refused: Story = {
  args: {
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: false,
      formError: "The space is frozen or does not exist.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: /^Code/ }), "A1");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("frozen");
  },
};
