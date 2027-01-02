import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { EntityCreationResult } from "@/lib/entities/newEntity";
import { permId } from "@/lib/mocks/entityBuilders";
import { NewSpaceForm } from "./NewSpaceForm.client";

const meta = {
  title: "Entities/Create/NewSpaceForm",
  component: NewSpaceForm,
  args: {
    canCreate: true,
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: true,
      permId: permId("LASER_LAB"),
      code: "LASER_LAB",
    })),
  },
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "600px" } },
  },
} satisfies Meta<typeof NewSpaceForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Creates the space and opens its page. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("link", { name: "Space" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(canvas.queryByRole("combobox")).toBeNull();
    await userEvent.type(
      canvas.getByRole("textbox", { name: /^Code/ }),
      "laser_lab",
    );
    await userEvent.click(
      await canvas.findByRole(
        "textbox",
        { name: "Description" },
        { timeout: 5000 },
      ),
    );
    await userEvent.keyboard("Lasers");
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledWith({
      code: "LASER_LAB",
      description: "<p>Lasers</p>",
    });
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith("/space/LASER_LAB"),
    );
    await waitFor(() =>
      expect(screen.getByText("LASER_LAB created")).toBeVisible(),
    );
  },
};

/** openBIS generates no codes for spaces, so nothing is sent without one. */
export const CodeMissing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(await canvas.findByText("Required")).toBeVisible();
    await expect(args.onCreate).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: /^Code/ })).toHaveFocus(),
    );
  },
};

/** The code is taken: everything typed stays, and the error is at the field. */
export const CodeTaken: Story = {
  args: {
    onCreate: fn(async (): Promise<EntityCreationResult> => ({
      ok: false,
      codeError: "There is already a space NANO_LAB on this server",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    const code = canvas.getByRole("textbox", { name: /^Code/ });
    await userEvent.type(code, "NANO_LAB{Control>}s{/Control}");
    await expect(await canvas.findByText(/^There is already/)).toBeVisible();
    await expect(code).toHaveValue("NANO_LAB");
    await expect(getRouter().push).not.toHaveBeenCalled();
  },
};

/** Opened by its address, without the right to create spaces. */
export const WithoutRight: Story = {
  args: { canCreate: false },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "You cannot create spaces" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** Administrators of a server with the ELN choose where the space belongs. */
export const Inventory: Story = {
  args: { canChangeInventory: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText("Lab notebook")).toBeChecked();
    await userEvent.type(
      canvas.getByRole("textbox", { name: /^Code/ }),
      "chemicals",
    );
    await userEvent.click(canvas.getByLabelText("Inventory, read-only"));
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onCreate).toHaveBeenCalledWith({
      code: "CHEMICALS",
      description: undefined,
      inventory: "INVENTORY_READ_ONLY",
    });
  },
};
