import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type {
  TokenCreationResult,
  TokenRevocationResult,
} from "@/lib/accessTokens/accessToken";
import { mockAccessTokens } from "@/lib/mocks/mockAccessTokens";
import { AccessTokenList } from "./AccessTokenList.client";

const ownTokens = mockAccessTokens.filter(({ isOwn }) => isOwn);

const meta = {
  title: "Settings/AccessTokenList",
  component: AccessTokenList,
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { pathname: "/settings/access-tokens" },
    },
  },
  args: {
    isEnabled: true,
    maxValidity: 30 * 86_400_000,
    tokens: ownTokens,
    onCreate: fn(async (): Promise<TokenCreationResult> => ({
      ok: true,
      secret: "$pat-maria.garcia-260301120000000x0123456789ABCDEF",
      validTo: "2026-03-31T12:00:00Z",
    })),
    onRevoke: fn(async (): Promise<TokenRevocationResult> => ({ ok: true })),
  },
} satisfies Meta<typeof AccessTokenList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Expires soon")).toBeVisible();
    await expect(canvas.getByText("Expired")).toBeVisible();
    await expect(canvas.queryByText("All users")).toBeNull();
  },
};

/** Administrators of the server can also see and revoke those of others. */
export const Administrator: Story = {
  args: { tokens: mockAccessTokens },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Mine")).toBeChecked();
    await expect(canvas.queryByText("Spectrometer upload")).toBeNull();
  },
};

export const AllUsers: Story = {
  args: { tokens: mockAccessTokens },
  parameters: {
    nextjs: { appDirectory: true, navigation: { query: { show: "all" } } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("All users")).toBeChecked();
    await expect(canvas.getByText("Spectrometer upload")).toBeVisible();
    await expect(
      canvas.getByRole("columnheader", { name: "User" }),
    ).toBeVisible();
  },
};

export const Revoke: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Revoke Workshop" }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Revoke" }));
    await expect(args.onRevoke).toHaveBeenCalledWith("d4");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

export const Empty: Story = {
  args: { tokens: [] },
};

/** One word as long as this must not push the other columns away. */
export const LongName: Story = {
  args: { tokens: [{ ...ownTokens[0], name: "Export".repeat(50) }] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("columnheader", { name: "Created" }),
    ).toBeVisible();
    const table = canvas.getByRole("table");
    await expect(table.scrollWidth).toBeLessThanOrEqual(
      table.parentElement!.parentElement!.clientWidth,
    );
  },
};

/** The server does not allow tokens. */
export const SwitchedOff: Story = {
  args: { isEnabled: false, tokens: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Access tokens are switched off"),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "New token" }),
    ).toBeNull();
  },
};
