import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TokenRevocationResult } from "@/lib/accessTokens/accessToken";
import { mockAccessTokens } from "@/lib/mocks/mockAccessTokens";
import { RevokeTokenDialog } from "./RevokeTokenDialog.client";

const meta = {
  title: "Settings/RevokeTokenDialog",
  component: RevokeTokenDialog,
  args: {
    token: mockAccessTokens[0],
    onClose: fn(),
    onRevoke: fn(async (): Promise<TokenRevocationResult> => ({ ok: true })),
    onDone: fn(),
  },
} satisfies Meta<typeof RevokeTokenDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Revoke" }));
    await expect(args.onDone).toHaveBeenCalledWith(mockAccessTokens[0]);
  },
};

/** An administrator sees whose token it is. */
export const OfAnotherUser: Story = {
  args: { token: mockAccessTokens[1] },
  play: async () => {
    await expect(
      await screen.findByText(/Revoke Spectrometer upload of Dr\. Doe\?/),
    ).toBeInTheDocument();
  },
};

/** Somebody else has revoked it in the meantime. */
export const Refused: Story = {
  args: {
    onRevoke: fn(async (): Promise<TokenRevocationResult> => ({
      ok: false,
      formError: "This token no longer exists.",
    })),
  },
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Revoke" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "no longer exists",
    );
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};
