import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { AddComment } from "@/lib/comments/model";
import {
  incompleteComments,
  longComments,
  manyComments,
  mockComments,
} from "@/lib/mocks/mockComments";
import { EntityComments } from "./EntityComments.client";

const PERM_ID = "story-comments";

const meta = {
  title: "Entities/Comments/EntityComments",
  component: EntityComments,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    kind: "OBJECT",
    permId: PERM_ID,
    comments: mockComments,
    canAdd: true,
    onAdd: fn<AddComment>(async () => ({ ok: true, modificationDate: 1 })),
  },
  // Text that was not sent stays in the browser tab.
  beforeEach: () => sessionStorage.clear(),
} satisfies Meta<typeof EntityComments>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A comment is saved at once; the page then loads the new list. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    const button = canvas.getByRole("button", { name: "Add comment" });
    await expect(button).toBeDisabled();

    const input = canvas.getByRole("textbox", { name: "New comment" });
    await userEvent.type(input, "Refilled");
    await userEvent.click(button);
    await expect(args.onAdd).toHaveBeenCalledWith(
      "OBJECT",
      PERM_ID,
      "Refilled",
    );
    await expect(await screen.findByText("Comment added")).toBeInTheDocument();
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
    await expect(input).toHaveValue("");
    await expect(input).toHaveFocus();
  },
};

/** Enter makes a new line, because comments can have several. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: "New comment" });
    await userEvent.type(input, "Line 1{Enter}Line 2");
    await expect(args.onAdd).not.toHaveBeenCalled();
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await expect(args.onAdd).toHaveBeenCalledWith(
      "OBJECT",
      PERM_ID,
      "Line 1\nLine 2",
    );
  },
};

/** No comments, only the field. */
export const Empty: Story = { args: { comments: [] } };

/** The user may not change the entity, or it is frozen. */
export const ReadOnly: Story = {
  args: { canAdd: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** Of a long log, the last ones show first. */
export const ManyComments: Story = {
  args: { comments: manyComments },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(10);
    await expect(canvas.getByText(/^Day 23:/)).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show 13 earlier comments" }),
    );
    await expect(canvas.getAllByRole("listitem")).toHaveLength(23);
    await expect(canvas.getByRole("list")).toHaveFocus();
  },
};

export const LongText: Story = { args: { comments: longComments } };

/** Entries without an author, a date, or a text. */
export const IncompleteEntries: Story = {
  args: { comments: incompleteComments },
};

/** openBIS refused it. The text stays. */
export const Refused: Story = {
  args: {
    onAdd: fn<AddComment>(async () => ({
      ok: false,
      error: "Not possible, because QD_REF_CdSe is frozen in openBIS.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "New comment" });
    await userEvent.type(input, "Refilled");
    await userEvent.click(canvas.getByRole("button", { name: "Add comment" }));
    await expect(await canvas.findByText(/is frozen in openBIS/)).toBeVisible();
    await expect(input).toHaveValue("Refilled");
    await expect(getRouter().refresh).not.toHaveBeenCalled();
  },
};

/** The server failed: the code leads to the entry in its log. */
export const ServerError: Story = {
  args: {
    onAdd: fn<AddComment>(async () => ({
      ok: false,
      error: "The comment may not have been saved. Reload the page to check.",
      errorCode: "4f9c02e1",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "New comment" }),
      "Refilled",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Add comment" }));
    await expect(await canvas.findByText("4f9c02e1")).toBeVisible();
  },
};

/** Without an answer, nobody knows whether it was saved. */
export const NoAnswer: Story = {
  args: {
    onAdd: fn<AddComment>(async () => {
      throw new Error("HTTP status 502");
    }),
  },
  play: async (context) => {
    const { canvas, userEvent } = context;
    const input = canvas.getByRole("textbox", { name: "New comment" });
    await userEvent.type(input, "Refilled");
    await userEvent.click(canvas.getByRole("button", { name: "Add comment" }));
    await expect(
      await canvas.findByText(/may not have been saved/),
    ).toBeVisible();
  },
};

/** Text that was not sent is there again when the user comes back. */
export const UnsentText: Story = {
  beforeEach: () =>
    sessionStorage.setItem(
      `nextlabis:comment:OBJECT:${PERM_ID}`,
      JSON.stringify("Half a sent"),
    ),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "New comment" })).toHaveValue(
        "Half a sent",
      ),
    );
  },
};
