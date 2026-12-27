"use client";

import { ActionIcon, Anchor, Group, Paper, Tooltip } from "@mantine/core";
import { IconPencil, IconUnlink } from "@tabler/icons-react";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useEffect, useRef } from "react";

import { getLinkTarget, removeLink } from "./richTextLink";
import classes from "./RichText.module.css";

export interface RichTextLinkBubbleProps {
  editor: Editor;
  /** Opens the form for the text and the address of the link. */
  onEdit: () => void;
}

/**
 * Shows the address of the link at the cursor below it, with buttons to open,
 * change, and remove it: a click on a link while editing only places the
 * cursor. For mouse and touch; the keyboard has Ctrl+K, so Tab passes it by.
 */
export function RichTextLinkBubble({
  editor,
  onEdit,
}: RichTextLinkBubbleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const href = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor.isActive("link") ? getLinkTarget(editor).href : "",
  });

  useEffect(() => {
    // Tiptap makes it a stop of the Tab key.
    if (ref.current) ref.current.tabIndex = -1;
  }, []);

  return (
    <BubbleMenu
      ref={ref}
      editor={editor}
      updateDelay={0}
      shouldShow={({ editor, view, element }) =>
        editor.isActive("link") &&
        (view.hasFocus() || element.contains(document.activeElement))
      }
      options={{ placement: "bottom-start", offset: 4 }}
      className={classes.bubble}
      role="group"
      aria-label="Link at the cursor"
    >
      <Paper withBorder shadow="sm" px="xs" py={4}>
        <Group gap={4} wrap="nowrap">
          {/* The address; opens in a new tab. */}
          <Anchor
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            size="sm"
            truncate
            maw={220}
            mr={4}
            tabIndex={-1}
          >
            {href}
          </Anchor>
          <Tooltip label="Edit link" withArrow>
            <ActionIcon
              variant="subtle"
              color="gray"
              className={classes.control}
              tabIndex={-1}
              aria-label="Edit link"
              onClick={onEdit}
            >
              <IconPencil size={16} aria-hidden />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Remove link" withArrow>
            <ActionIcon
              variant="subtle"
              color="gray"
              className={classes.control}
              tabIndex={-1}
              aria-label="Remove link"
              onClick={() => {
                removeLink(editor, getLinkTarget(editor));
                editor.commands.focus();
              }}
            >
              <IconUnlink size={16} aria-hidden />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Paper>
    </BubbleMenu>
  );
}
