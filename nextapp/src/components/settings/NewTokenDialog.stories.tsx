import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type {
  NewAccessToken,
  TokenCreationResult,
} from "@/lib/accessTokens/accessToken";
import { NewTokenDialog } from "./NewTokenDialog.client";

const SECRET = "$pat-maria.garcia-260301120000000x0123456789ABCDEF";

const meta = {
  title: "Settings/NewTokenDialog",
  component: NewTokenDialog,
  args: {
    opened: true,
    maxValidity: 30 * 86_400_000,
    onCreate: fn(
      async (token: NewAccessToken): Promise<TokenCreationResult> => ({
        ok: true,
        secret: SECRET,
        validTo: token.validTo.toISOString(),
      }),
    ),
    onClose: fn(),
  },
} satisfies Meta<typeof NewTokenDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const findDialog = async () => within(await screen.findByRole("dialog"));

/** The token can be copied only here. */
export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = await findDialog();
    await expect(
      dialog.getByText("At most 30 days on this server"),
    ).toBeInTheDocument();
    await userEvent.type(dialog.getByLabelText(/^Name/), " Nightly export ");
    await userEvent.click(dialog.getByRole("button", { name: "Create token" }));
    await expect(args.onCreate).toHaveBeenCalledWith({
      name: "Nightly export",
      validTo: new Date("2026-03-31T23:59:59"),
    });
    await expect(await dialog.findByLabelText("Token")).toHaveValue(SECRET);
    await userEvent.click(dialog.getByRole("button", { name: "Done" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** The calendar offers no day after the limit of the server. */
export const ShortValidity: Story = {
  args: { maxValidity: 2 * 86_400_000 },
  play: async ({ userEvent }) => {
    const dialog = await findDialog();
    await userEvent.click(dialog.getByLabelText("Last day"));
    const day = (name: string) => screen.findByRole("button", { name });
    await waitFor(async () => expect(await day("3 March 2026")).toBeVisible());
    await expect(await day("4 March 2026")).toBeDisabled();
  },
};

export const NameMissing: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = await findDialog();
    await userEvent.click(dialog.getByRole("button", { name: "Create token" }));
    await expect(await dialog.findByText("Required")).toBeInTheDocument();
    await expect(args.onCreate).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: {
    onCreate: fn(async (): Promise<TokenCreationResult> => ({
      ok: false,
      formError: "The server could not create the token.",
      errorCode: "4f1c2a90",
    })),
  },
  play: async ({ userEvent }) => {
    const dialog = await findDialog();
    await userEvent.type(dialog.getByLabelText(/^Name/), "Nightly export");
    await userEvent.click(dialog.getByRole("button", { name: "Create token" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "could not create the token",
    );
  },
};
