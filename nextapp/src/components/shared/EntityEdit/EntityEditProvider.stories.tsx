import { Text, TextInput } from "@mantine/core";
import { notificationsStore } from "@mantine/notifications";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useMemo, useRef, useState } from "react";
import { expect, fn, mocked, screen, waitFor } from "storybook/test";

import type { EntitySaveResult } from "@/lib/entities/entityPatch";
import { EntityEditButton } from "./EntityEditButton.client";
import {
  ENTITY_EDIT_ERRORS,
  EntityEditProvider,
} from "./EntityEditProvider.client";
import { useEntityEditPart } from "./entityEditContext";

/** Smallest possible part: one mandatory text property. */
function TextPart({
  code,
  label,
  stored: initial,
}: {
  code: string;
  label: string;
  stored: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [stored, setStored] = useState(initial);
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const fields = useMemo(() => {
    const field = {
      key: code,
      label,
      changed: value !== stored,
      hasError: error !== null,
    };
    return field.changed || field.hasError ? [field] : [];
  }, [code, label, value, stored, error]);

  const { mode, saving } = useEntityEditPart(
    {
      fields,
      locked: false,
      backup: "none",
    },
    {
      prepare: () => {
        setError(value === "" ? "Required" : null);
        if (value === "") return null;
        return value === stored ? {} : { properties: { [code]: value } };
      },
      applyResult: (result) => {
        if (result.ok) setStored(value);
        else setError(result.propertyErrors?.[code] ?? null);
        return [];
      },
      discard: () => {
        setValue(stored);
        setError(null);
        return () => {
          setValue(value);
          setError(error);
        };
      },
      focus: () => inputRef.current?.focus(),
      focusFirstError: () => {
        if (error === null) return false;
        inputRef.current?.focus();
        return true;
      },
      focusField: () => inputRef.current?.focus(),
    },
  );

  if (mode === "view") {
    return (
      <Text>
        {label}: {value}
      </Text>
    );
  }
  return (
    <TextInput
      ref={inputRef}
      label={label}
      value={value}
      error={error}
      disabled={saving}
      onChange={(event) => setValue(event.currentTarget.value)}
    />
  );
}

const saveSucceeds = async (): Promise<EntitySaveResult> => ({ ok: true });

const meta = {
  title: "Shared/EntityEdit/EntityEditProvider",
  component: EntityEditProvider,
  args: {
    onSave: fn(saveSucceeds),
    children: (
      <>
        <div>
          <EntityEditButton />
        </div>
        <TextPart code="NAME" label="Name" stored="Batch 1" />
        <TextPart code="NOTES" label="Notes" stored="Stored at 4 °C" />
      </>
    ),
  },
  argTypes: {
    initialMode: { control: "inline-radio", options: ["view", "edit"] },
    children: { control: false },
  },
} satisfies Meta<typeof EntityEditProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One button starts editing for every part; the first one gets the focus. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await waitFor(() => expect(canvas.getByLabelText("Name")).toHaveFocus());
    await expect(canvas.getByLabelText("Notes")).toBeVisible();
    await expect(canvas.getByText("No changes")).toBeVisible();
  },
};

/** The changes of all parts are saved in one call. */
export const SaveAllParts: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.type(canvas.getByLabelText("Notes"), ", dark");
    await expect(canvas.getByText("2 unsaved changes")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledOnce();
    await expect(args.onSave).toHaveBeenCalledWith({
      properties: { NAME: "Batch 1b", NOTES: "Stored at 4 °C, dark" },
    });
    const edit = await canvas.findByRole("button", { name: "Edit" });
    await waitFor(() => expect(edit).toHaveFocus());
    await waitFor(() =>
      expect(screen.getByText("2 changes saved")).toBeVisible(),
    );
  },
};

/** Ctrl+S (⌘S on a Mac) saves from within a field; without changes nothing happens. */
export const SaveWithShortcut: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.keyboard("{Backspace}{Control>}s{/Control}");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByLabelText("Name")).toBeVisible();

    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.keyboard("{Control>}s{/Control}");
    await expect(args.onSave).toHaveBeenCalledWith({
      properties: { NAME: "Batch 1b" },
    });
  },
};

/** The bar lists the changed fields of all parts and leads to them. */
export const ListOfChanges: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.type(canvas.getByLabelText("Notes"), ", dark");
    await userEvent.click(
      canvas.getByRole("button", { name: "2 unsaved changes" }),
    );
    const notes = await canvas.findByRole("button", { name: "Notes" });
    await userEvent.click(notes);
    await expect(canvas.getByLabelText("Notes")).toHaveFocus();
  },
};

/** An error in one part keeps everything from being sent. */
export const ErrorInOnePart: Story = {
  args: { initialMode: "edit" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    const notes = canvas.getByLabelText("Notes");
    await userEvent.clear(notes);
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(canvas.getByText("1 field needs attention")).toBeVisible();
    await waitFor(() => expect(notes).toHaveFocus());
  },
};

/** Discarding resets every part and goes back to view mode, without asking. */
export const DiscardAllParts: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.clear(canvas.getByLabelText("Notes"));
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByText("Name: Batch 1")).toBeVisible();
    await expect(canvas.getByText("Notes: Stored at 4 °C")).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** *Undo* brings back the changes of every part, and the edit mode. */
export const UndoDiscard: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    await DiscardAllParts.play?.(context);
    await waitFor(() =>
      expect(screen.getByText("2 changes discarded")).toBeVisible(),
    );
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await expect(canvas.getByLabelText("Name")).toHaveValue("Batch 1b");
    await expect(canvas.getByLabelText("Notes")).toHaveValue("");
    await expect(canvas.getByText("2 unsaved changes")).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText("2 changes discarded")).toBeNull(),
    );
  },
};

/** With the keyboard, *Undo* is many steps away, so the message stays. */
export const DiscardWithKeyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.tab();
    canvas.getByRole("button", { name: "Discard" }).focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByText("1 change discarded");
    const { notifications } = notificationsStore.getState();
    await expect(notifications[0].autoClose).toBe(false);
  },
};

/** Without changes there is nothing to undo. */
export const CancelWithoutChanges: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible();
    await expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  },
};

/** Editing again gives up the discarded changes. */
export const EditAfterDiscard: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    await DiscardAllParts.play?.(context);
    await waitFor(() =>
      expect(screen.getByText("2 changes discarded")).toBeVisible(),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await waitFor(() =>
      expect(screen.queryByText("2 changes discarded")).toBeNull(),
    );
  },
};

/** The request fails: edit mode stays, nothing typed is lost. */
export const SaveFails: Story = {
  args: {
    initialMode: "edit",
    onSave: fn(async () => {
      throw new Error("offline");
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      ENTITY_EDIT_ERRORS.saveFailed,
    );
    await expect(canvas.getByLabelText("Name")).toHaveValue("Batch 1b");
    await expect(screen.queryByText(/changes? saved$/)).toBeNull();
  },
};

/** The server failed: the bar shows the code of the error, until the next try. */
export const ServerFails: Story = {
  args: { initialMode: "edit" },
  play: async ({ args, canvas, userEvent }) => {
    mocked(args.onSave).mockResolvedValueOnce({
      ok: false,
      errorCode: "4f9c02e1",
    });
    await userEvent.type(canvas.getByLabelText("Name"), "b");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent(ENTITY_EDIT_ERRORS.saveFailed);
    await expect(alert).toHaveTextContent(/4f9c02e1/);
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(canvas.queryByText(/4f9c02e1/)).toBeNull());
  },
};

/** A frozen entity has no edit mode. */
export const Frozen: Story = {
  args: { frozen: true, initialMode: "edit" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByText(/^Frozen in openBIS/)).toBeVisible();
  },
};

/**
 * A new entity can be saved without changes. The caller then leaves the page;
 * until it is gone, the form is locked.
 */
export const NewEntity: Story = {
  args: { initialMode: "edit", saveLabel: "Create", onSaved: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Create" }));
    await expect(args.onSave).toHaveBeenCalledWith({});
    await waitFor(() => expect(args.onSaved).toHaveBeenCalledOnce());
    await expect(canvas.getByLabelText("Name")).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Create" })).toBeDisabled();
  },
};
