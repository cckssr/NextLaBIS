import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import type { ChangeResult } from "@/lib/eln/model";
import { InventorySpaces } from "./InventorySpaces.client";

const meta = {
  title: "Settings/InventorySpaces",
  component: InventorySpaces,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    spaces: [
      { code: "LAB_STOCK", use: "INVENTORY", isFixed: false },
      { code: "METHODS", use: "INVENTORY", isFixed: true },
      { code: "SAFETY", use: "INVENTORY_READ_ONLY", isFixed: false },
      { code: "SPACE_ONE", use: "NOTEBOOK", isFixed: false },
    ],
    canChange: true,
    onChange: fn(async (): Promise<ChangeResult> => ({ ok: true })),
  },
} satisfies Meta<typeof InventorySpaces>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The ELN does not let go of its own spaces, so those have no choice. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.queryByRole("combobox", { name: /^METHODS/ }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("combobox", { name: /^SPACE_ONE/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Inventory" }),
    );
    await expect(args.onChange).toHaveBeenCalledWith("SPACE_ONE", "INVENTORY");
    await expect(
      await screen.findByText("SPACE_ONE: Inventory"),
    ).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "SPACE_ONE",
      "NOTEBOOK",
    );
  },
};

/** The text of the filter is in the address. */
export const Filtered: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { query: { q: "one space" } } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 space")).toBeVisible();
  },
};

export const NoMatch: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { query: { q: "nowhere" } } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No space matches the filter")).toBeVisible();
  },
};

export const Refused: Story = {
  args: {
    onChange: fn(async (): Promise<ChangeResult> => ({
      ok: false,
      formError: "You do not have the right to make this change.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: /^LAB_STOCK/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Lab notebook" }),
    );
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "LAB_STOCK: You do not have the right",
    );
  },
};

/** Without the ELN, nothing reads the setting. */
export const WithoutEln: Story = { args: { spaces: null } };

/** openBIS does not show the settings to others either. */
export const WithoutRights: Story = {
  args: { spaces: null, canChange: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Only administrators/)).toBeVisible();
  },
};
