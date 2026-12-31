import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useRef } from "react";
import { expect, fn } from "storybook/test";

import {
  EntityEditButton,
  type EntityEditButtonProps,
} from "./EntityEditButton.client";
import {
  EntityEditContext,
  type EntityEditContextValue,
} from "./entityEditContext";

type State = Pick<
  EntityEditContextValue,
  "mode" | "frozen" | "locked" | "reloading"
> &
  EntityEditButtonProps;

const startEditing = fn();

function ButtonInState({ secondary, ...state }: State) {
  const editButtonRef = useRef<HTMLButtonElement>(null);
  return (
    <EntityEditContext
      value={{
        ...state,
        saving: false,
        resume: false,
        startEditing,
        parents: null,
        editButtonRef,
        reportPart: () => {},
        removePart: () => {},
      }}
    >
      <EntityEditButton secondary={secondary} />
    </EntityEditContext>
  );
}

const meta = {
  title: "Shared/EntityEdit/EntityEditButton",
  component: EntityEditButton,
  args: { mode: "view", frozen: false, locked: false, reloading: false },
  render: (args) => <ButtonInState {...args} />,
} satisfies Meta<State>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  beforeEach: () => {
    startEditing.mockClear();
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(startEditing).toHaveBeenCalledOnce();
  },
};

/** A found draft waits for a decision of the user. */
export const Locked: Story = { args: { locked: true } };

/** The page is loaded again after saving. The button keeps the focus. */
export const Reloading: Story = {
  args: { reloading: true },
  beforeEach: () => {
    startEditing.mockClear();
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Edit" });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(startEditing).not.toHaveBeenCalled();
  },
};

export const Frozen: Story = { args: { frozen: true } };

/** In the header that stays while scrolling. */
export const Secondary: Story = { args: { secondary: true } };

/** The note stands next to the first button already. */
export const SecondaryFrozen: Story = {
  args: { secondary: true, frozen: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/^Frozen/)).toBeNull();
  },
};

/** In edit mode the bar at the bottom takes over. */
export const InEditMode: Story = {
  args: { mode: "edit" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
