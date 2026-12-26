"use client";

import { Kbd, Menu, Text, Toolbar } from "@mantine/core";
import { useOs } from "@mantine/hooks";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBold,
  IconChevronDown,
  IconDots,
  IconItalic,
  IconList,
  IconListNumbers,
  IconSubscript,
  IconSuperscript,
  IconTable,
  type Icon,
} from "@tabler/icons-react";
import { findParentNode, useEditorState, type Editor } from "@tiptap/react";
import { Fragment, type Ref } from "react";

import { DEFAULT_MARKER } from "@/lib/richText/extensions";
import classes from "./RichText.module.css";
import {
  ALIGNMENTS,
  BLOCK_STYLES,
  insertTable,
  TABLE_COMMANDS,
  type RichTextCommand,
} from "./richTextCommands";
import { RichTextLinkButton } from "./RichTextLinkButton.client";
import { RichTextSymbolButton } from "./RichTextSymbolButton.client";

export interface RichTextToolbarProps {
  editor: Editor;
  /** Name of the field, for screen readers. */
  label: string;
  ref?: Ref<HTMLDivElement>;
}

interface ToolbarButton extends RichTextCommand {
  icon: Icon;
}

const FORMATS: readonly ToolbarButton[] = [
  {
    label: "Bold",
    keys: "Mod+B",
    icon: IconBold,
    isActive: (editor) => editor.isActive("bold"),
    run: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    label: "Italic",
    keys: "Mod+I",
    icon: IconItalic,
    isActive: (editor) => editor.isActive("italic"),
    run: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    label: "Subscript",
    keys: "Mod+,",
    icon: IconSubscript,
    isActive: (editor) => editor.isActive("subscript"),
    run: (editor) =>
      editor.chain().focus().unsetSuperscript().toggleSubscript().run(),
  },
  {
    label: "Superscript",
    keys: "Mod+.",
    icon: IconSuperscript,
    isActive: (editor) => editor.isActive("superscript"),
    run: (editor) =>
      editor.chain().focus().unsetSubscript().toggleSuperscript().run(),
  },
];

/** Type of the list that holds the cursor directly, if it is nested. */
const innermostList = ({ state }: Editor) =>
  findParentNode(({ type }) => type.name.endsWith("List"))(state.selection)
    ?.node.type.name;

const LISTS: readonly ToolbarButton[] = [
  {
    label: "Bulleted list",
    keys: "Mod+Shift+8",
    icon: IconList,
    isActive: (editor) => innermostList(editor) === "bulletList",
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    label: "Numbered list",
    keys: "Mod+Shift+7",
    icon: IconListNumbers,
    isActive: (editor) => innermostList(editor) === "orderedList",
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
];

/** Formats that are needed less often, in the menu at the end. */
const MORE_FORMATS: readonly RichTextCommand[] = [
  {
    label: "Underline",
    keys: "Mod+U",
    isActive: (editor) => editor.isActive("underline"),
    run: (editor) => editor.chain().focus().toggleUnderline().run(),
  },
  {
    label: "Strikethrough",
    keys: "Mod+Shift+S",
    isActive: (editor) => editor.isActive("strike"),
    run: (editor) => editor.chain().focus().toggleStrike().run(),
  },
  {
    label: "Highlight",
    keys: "Mod+Shift+H",
    isActive: (editor) => editor.isActive("highlight"),
    run: (editor) =>
      editor.chain().focus().toggleMark("highlight", DEFAULT_MARKER).run(),
  },
  {
    label: "Quote",
    keys: "Mod+Shift+B",
    isActive: (editor) => editor.isActive("blockquote"),
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
];

const CLEAR_FORMATTING: RichTextCommand = {
  label: "Clear formatting",
  run: (editor) =>
    editor.chain().focus().unsetAllMarks().unsetTextAlign().run(),
};

/** Level of a list item. A keyboard has Tab for it, a tablet does not. */
const LIST_LEVELS: readonly RichTextCommand[] = [
  {
    label: "Indent list item",
    keys: "Tab",
    run: (editor) => editor.chain().focus().sinkListItem("listItem").run(),
  },
  {
    label: "Outdent list item",
    keys: "Shift+Tab",
    run: (editor) => editor.chain().focus().liftListItem("listItem").run(),
  },
];

const HISTORY: readonly (ToolbarButton & { id: "undo" | "redo" })[] = [
  {
    id: "undo",
    label: "Undo",
    keys: "Mod+Z",
    icon: IconArrowBackUp,
    run: (editor) => editor.chain().focus().undo().run(),
  },
  {
    id: "redo",
    label: "Redo",
    keys: "Mod+Shift+Z",
    icon: IconArrowForwardUp,
    run: (editor) => editor.chain().focus().redo().run(),
  },
];

/** Marks a button as one that the arrow keys of the toolbar reach. */
const TOOLBAR_ITEM = { "data-toolbar-toggle": true };

/**
 * Buttons above a rich text. Frequent formats have a button; the rest is in
 * menus with words, which are easier to understand than more icons. The
 * whole toolbar is one stop for the Tab key: the arrow keys move within it, and
 * Escape leads back to the text.
 */
export function RichTextToolbar({ editor, label, ref }: RichTextToolbarProps) {
  const isMac = ["macos", "ios"].includes(useOs());
  const showKeys = (keys: string) =>
    isMac
      ? keys
          .replace("Mod", "⌘")
          .replace("Alt", "⌥")
          .replace("Shift", "⇧")
          .replaceAll("+", "")
      : keys.replace("Mod", "Ctrl");

  // Renders only when one of these changes, not on every key.
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      active: [
        ...BLOCK_STYLES,
        ...FORMATS,
        ...LISTS,
        ...MORE_FORMATS,
        ...ALIGNMENTS,
      ]
        .filter((command) => command.isActive?.(editor))
        .map((command) => command.label),
      inTable: editor.isActive("table"),
      inList: editor.isActive("listItem"),
      undo: editor.can().undo(),
      redo: editor.can().redo(),
    }),
  });
  const isActive = (command: RichTextCommand) =>
    state.active.includes(command.label);
  const blockStyle = BLOCK_STYLES.find(isActive) ?? BLOCK_STYLES[0];

  const button = (command: ToolbarButton, disabled = false) => (
    <MantineEditor.Control
      key={command.label}
      {...TOOLBAR_ITEM}
      className={classes.control}
      aria-label={command.label}
      title={
        command.keys
          ? `${command.label} (${showKeys(command.keys)})`
          : command.label
      }
      active={command.isActive ? isActive(command) : undefined}
      disabled={disabled}
      onClick={() => command.run(editor)}
    >
      <command.icon size={18} stroke={1.75} aria-hidden />
    </MantineEditor.Control>
  );

  const keysOf = ({ keys }: RichTextCommand) =>
    keys && (
      <Kbd size="xs" className={classes.keys}>
        {showKeys(keys)}
      </Kbd>
    );

  const menuItem = (command: RichTextCommand) =>
    command.isActive ? (
      <Menu.CheckboxItem
        key={command.label}
        closeMenuOnClick
        checked={isActive(command)}
        onChange={() => command.run(editor)}
        rightSection={keysOf(command)}
      >
        {command.label}
      </Menu.CheckboxItem>
    ) : (
      <Menu.Item
        key={command.label}
        onClick={() => command.run(editor)}
        rightSection={keysOf(command)}
      >
        {command.label}
      </Menu.Item>
    );

  /** Commands of which one always applies. */
  const menuChoice = (commands: readonly RichTextCommand[]) => (
    <Menu.RadioGroup
      value={commands.find(isActive)?.label ?? null}
      onChange={(label) =>
        commands.find((command) => command.label === label)?.run(editor)
      }
    >
      {commands.map((command) => (
        <Menu.RadioItem
          key={command.label}
          value={command.label}
          closeMenuOnClick
          rightSection={keysOf(command)}
        >
          {command.label}
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );

  const divider = <span className={classes.divider} aria-hidden />;

  return (
    <Toolbar
      ref={ref}
      className={classes.toolbar}
      withBorder={false}
      aria-label={`Formatting of ${label}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") editor.commands.focus();
      }}
    >
      {/* Text or heading; the button shows the style at the cursor. */}
      <Menu position="bottom-start" withinPortal>
        <Menu.Target>
          <MantineEditor.Control
            {...TOOLBAR_ITEM}
            className={classes.control}
            title="Paragraph style"
            aria-label={`Paragraph style: ${blockStyle.label}`}
          >
            <Text span size="sm" miw={68} ta="start">
              {blockStyle.label}
            </Text>
            <IconChevronDown size={14} aria-hidden />
          </MantineEditor.Control>
        </Menu.Target>
        <Menu.Dropdown>{menuChoice(BLOCK_STYLES)}</Menu.Dropdown>
      </Menu>
      {divider}
      {FORMATS.map((command) => button(command))}
      {divider}
      {LISTS.map((command) => button(command))}
      {divider}
      <RichTextLinkButton
        editor={editor}
        title={`Link (${showKeys("Mod+K")})`}
      />

      {/* Inserts a table, or changes the one at the cursor. */}
      {state.inTable ? (
        <Menu position="bottom-start" withinPortal>
          <Menu.Target>
            <MantineEditor.Control
              {...TOOLBAR_ITEM}
              className={classes.control}
              title="Change table"
              aria-label="Change table"
              data-active
            >
              <IconTable size={18} stroke={1.75} aria-hidden />
              <IconChevronDown size={14} aria-hidden />
            </MantineEditor.Control>
          </Menu.Target>
          <Menu.Dropdown>
            {TABLE_COMMANDS.map((commands, index) => (
              <Fragment key={commands[0].label}>
                {index > 0 && <Menu.Divider />}
                {commands.map(menuItem)}
              </Fragment>
            ))}
          </Menu.Dropdown>
        </Menu>
      ) : (
        button({ label: "Insert table", icon: IconTable, run: insertTable })
      )}
      <RichTextSymbolButton editor={editor} />

      {/* Formats that are needed less often. */}
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <MantineEditor.Control
            {...TOOLBAR_ITEM}
            className={classes.control}
            title="More formatting"
            aria-label="More formatting"
          >
            <IconDots size={18} aria-hidden />
          </MantineEditor.Control>
        </Menu.Target>
        <Menu.Dropdown>
          {state.inList && (
            <>
              {LIST_LEVELS.map(menuItem)}
              <Menu.Divider />
            </>
          )}
          {MORE_FORMATS.map(menuItem)}
          <Menu.Divider />
          {menuChoice(ALIGNMENTS)}
          <Menu.Divider />
          {menuItem(CLEAR_FORMATTING)}
        </Menu.Dropdown>
      </Menu>
      {divider}
      {/* Also here, because a tablet has no Ctrl+Z. */}
      {HISTORY.map((command) => button(command, !state[command.id]))}
    </Toolbar>
  );
}
