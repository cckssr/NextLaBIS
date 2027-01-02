import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { TypeGroupDialog } from "./TypeGroupDialog.client";

const done = async (code: string): Promise<TypeChangeResult> => ({
  ok: true,
  code,
});

const meta = {
  title: "Settings/TypeGroupDialog",
  component: TypeGroupDialog,
  args: {
    typeCodes: ["ENTRY", "MAGNETOMETRY", "MICROSCOPY", "XRD"],
    opened: true,
    onClose: fn(),
    onCreate: fn(({ code }) => done(code)),
    onChange: fn(done),
    onDone: fn(),
  },
} satisfies Meta<typeof TypeGroupDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const New: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Code" }),
      "imaging",
    );
    await userEvent.click(
      screen.getByRole("combobox", { name: "Object types" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "MICROSCOPY" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Create group" }));
    await expect(args.onCreate).toHaveBeenCalledWith({
      code: "IMAGING",
      typeCodes: ["MICROSCOPY"],
    });
    await expect(args.onDone).toHaveBeenCalledWith("IMAGING");
  },
};

/** Only the differences are sent, so that changes of others stay. */
export const Edit: Story = {
  args: { group: { code: "IMAGING", typeCodes: ["MICROSCOPY", "XRD"] } },
  play: async ({ args, userEvent }) => {
    await expect(
      await screen.findByRole("button", { name: "Save" }),
    ).toBeDisabled();
    await userEvent.click(
      screen.getByRole("combobox", { name: "Object types" }),
    );
    await userEvent.click(await screen.findByRole("option", { name: "ENTRY" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect(args.onChange).toHaveBeenCalledWith("IMAGING", {
      added: ["ENTRY"],
      removed: [],
    });
  },
};

export const CodeTaken: Story = {
  args: {
    onCreate: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      fieldErrors: { code: "This code is taken already" },
    })),
  },
  play: async ({ userEvent }) => {
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Code" }),
      "IMAGING",
    );
    await userEvent.click(screen.getByRole("button", { name: "Create group" }));
    await expect(
      await screen.findByText("This code is taken already"),
    ).toBeInTheDocument();
  },
};
