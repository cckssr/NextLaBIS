import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { mockBrandLogo } from "@/lib/mocks/mockBrandLogo";
import { mockOperatorLinks } from "@/lib/mocks/mockOperatorLinks";
import { SignInForm, type SignInFormProps } from "./SignInForm.client";

type OnSignIn = NonNullable<SignInFormProps["onSignIn"]>;

const meta = {
  title: "Auth/SignInForm",
  component: SignInForm,
  parameters: { layout: "fullscreen" },
  args: {
    title: "NextLaBIS",
    serverName: "openbis.example.org",
    returnPath: "/dashboard",
    onSignIn: fn<OnSignIn>(async () => null),
  },
} satisfies Meta<typeof SignInForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Logo from the branding folder of the operator. */
export const Branded: Story = {
  args: { title: "Physics Lab", logo: mockBrandLogo },
};

/** A notice, and links to imprint, privacy, and help. */
export const WithOperatorInfo: Story = {
  args: {
    notice: "Maintenance on Friday from 18:00 to 20:00.",
    links: mockOperatorLinks,
  },
};

/** The button stays busy until the next page has loaded. */
export const SigningIn: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^User/), " jane.doe ");
    await userEvent.type(canvas.getByLabelText(/^Password/), " secret {Enter}");
    await expect(args.onSignIn).toHaveBeenCalledOnce();
    await expect(args.onSignIn).toHaveBeenCalledWith(
      { userId: "jane.doe", password: " secret " },
      "/dashboard",
    );
    await expect(
      canvas.getByRole("button", { name: "Sign in" }),
    ).toHaveAttribute("data-loading");
  },
};

/** The password is selected, so it can be typed again at once. */
export const Rejected: Story = {
  args: { onSignIn: fn<OnSignIn>(async () => "rejected") },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^User/), "jane.doe");
    await userEvent.type(canvas.getByLabelText(/^Password/), "wrong{Enter}");
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "User or password is wrong.",
    );
    await expect(canvas.getByLabelText(/^Password/)).toHaveFocus();
    await expect(canvas.getByLabelText(/^User/)).toHaveValue("jane.doe");
  },
};

/** An installation can add a message and a contact. */
export const WithContact: Story = {
  args: {
    info: {
      message: "Use your university account.\nGuests get one from the library.",
      contactEmail: "openbis-support@example.org",
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "openbis-support@example.org" }),
    ).toHaveAttribute("href", "mailto:openbis-support@example.org");
    await expect(canvas.getByText(/Use your university account/)).toBeVisible();
  },
};

/** openBIS is starting or cannot be reached. */
export const Unavailable: Story = {
  args: { onSignIn: fn<OnSignIn>(async () => "unavailable") },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^User/), "jane.doe");
    await userEvent.type(canvas.getByLabelText(/^Password/), "secret{Enter}");
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "openBIS does not answer",
    );
  },
};

/**
 * The server runs another version than openBIS 20.10 or 7. Trying again does
 * not help, so the contact matters here
 * ([#665](https://github.com/cckssr/NextLaBIS/issues/665)).
 */
export const UnsupportedVersion: Story = {
  args: {
    info: { contactEmail: "openbis-support@example.org" },
    onSignIn: fn<OnSignIn>(async () => "unsupported"),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^User/), "jane.doe");
    await userEvent.type(canvas.getByLabelText(/^Password/), "secret{Enter}");
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "needs openBIS 20.10 or 7",
    );
  },
};

/** The name of the server wraps. */
export const LongServerName: Story = {
  args: {
    serverName:
      "electronic-lab-notebook.department-of-materials.research.university.example.org:8443",
  },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      window.innerWidth,
    );
  },
};
