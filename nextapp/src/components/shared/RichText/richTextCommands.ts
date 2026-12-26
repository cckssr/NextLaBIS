import {
  IconAlignCenter,
  IconAlignJustified,
  IconAlignLeft,
  IconAlignRight,
  type Icon,
} from "@tabler/icons-react";
import type { Editor } from "@tiptap/react";

/** A command of the editor, for a button of the toolbar or an item of a menu. */
export interface RichTextCommand {
  label: string;
  /** Keys as `Mod+B`; `Mod` is Ctrl, or ⌘ on a Mac. */
  keys?: string;
  /** Whether the text at the cursor has this format. */
  isActive?: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

/** A command that has a button, not only a menu item. */
export interface ToolbarCommand extends RichTextCommand {
  icon: Icon;
}

/** Paragraph styles, named like in the ELN. */
export const BLOCK_STYLES: readonly RichTextCommand[] = [
  {
    label: "Text",
    keys: "Mod+Alt+0",
    isActive: (editor) => !editor.isActive("heading"),
    run: (editor) => editor.chain().focus().setParagraph().run(),
  },
  ...([2, 3, 4] as const).map((level): RichTextCommand => ({
    label: `Heading ${level - 1}`,
    keys: `Mod+Alt+${level}`,
    isActive: (editor) => {
      // Other sources also use levels the ELN does not offer.
      const stored: unknown = editor.getAttributes("heading").level;
      if (typeof stored !== "number") return false;
      return Math.min(4, Math.max(2, stored)) === level;
    },
    run: (editor) => editor.chain().focus().setHeading({ level }).run(),
  })),
];

const alignmentCommand = (
  alignment: "center" | "right" | "justify",
  command: Pick<ToolbarCommand, "label" | "keys" | "icon">,
): ToolbarCommand => ({
  ...command,
  isActive: (editor) => editor.isActive({ textAlign: alignment }),
  run: (editor) => editor.chain().focus().setTextAlign(alignment).run(),
});

const ALIGNED: readonly ToolbarCommand[] = [
  alignmentCommand("center", {
    label: "Align center",
    keys: "Mod+Shift+E",
    icon: IconAlignCenter,
  }),
  alignmentCommand("right", {
    label: "Align right",
    keys: "Mod+Shift+R",
    icon: IconAlignRight,
  }),
  alignmentCommand("justify", {
    label: "Justify",
    keys: "Mod+Shift+J",
    icon: IconAlignJustified,
  }),
];

/** Left is the default and is not written to the text. */
export const ALIGNMENTS: readonly ToolbarCommand[] = [
  {
    label: "Align left",
    keys: "Mod+Shift+L",
    icon: IconAlignLeft,
    isActive: (editor) =>
      !ALIGNED.some((command) => command.isActive?.(editor)),
    run: (editor) => editor.chain().focus().unsetTextAlign().run(),
  },
  ...ALIGNED,
];

/** Rows and columns of a new table; more are added with the commands below. */
const NEW_TABLE = { rows: 3, cols: 3, withHeaderRow: true };

export const insertTable = (editor: Editor) =>
  editor.chain().focus().insertTable(NEW_TABLE).run();

/** Commands for the table at the cursor, in groups. */
export const TABLE_COMMANDS: readonly (readonly RichTextCommand[])[] = [
  [
    {
      label: "Insert row above",
      run: (editor) => editor.chain().focus().addRowBefore().run(),
    },
    {
      label: "Insert row below",
      run: (editor) => editor.chain().focus().addRowAfter().run(),
    },
    {
      label: "Insert column left",
      run: (editor) => editor.chain().focus().addColumnBefore().run(),
    },
    {
      label: "Insert column right",
      run: (editor) => editor.chain().focus().addColumnAfter().run(),
    },
  ],
  [
    {
      label: "Header row on or off",
      run: (editor) => editor.chain().focus().toggleHeaderRow().run(),
    },
    {
      label: "Header column on or off",
      run: (editor) => editor.chain().focus().toggleHeaderColumn().run(),
    },
    {
      label: "Merge or split cells",
      run: (editor) => editor.chain().focus().mergeOrSplit().run(),
    },
  ],
  [
    {
      label: "Delete row",
      run: (editor) => editor.chain().focus().deleteRow().run(),
    },
    {
      label: "Delete column",
      run: (editor) => editor.chain().focus().deleteColumn().run(),
    },
    {
      label: "Delete table",
      run: (editor) => editor.chain().focus().deleteTable().run(),
    },
  ],
];
