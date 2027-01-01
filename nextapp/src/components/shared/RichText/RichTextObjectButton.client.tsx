"use client";

import { Popover } from "@mantine/core";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import type { Editor } from "@tiptap/react";
import { useRef, useState, type ComponentType } from "react";

import { elnObjectAddress } from "@/lib/richText/objectLink";
import { ENTITY_KIND_ICONS } from "../entityKindIcons";
import classes from "./RichText.module.css";
import { applyLink, getLinkTarget } from "./richTextLink";

/** What a link to an object needs. */
export interface LinkedObject {
  permId: string;
  code: string;
  name?: string;
}

/** Form in which the user chooses the object. */
export type RichTextObjectForm = ComponentType<{
  onInsert: (object: LinkedObject) => void;
}>;

export interface RichTextObjectButtonProps {
  editor: Editor;
  form: RichTextObjectForm;
}

const ObjectIcon = ENTITY_KIND_ICONS.OBJECT;

/**
 * Inserts a link to an object, with its name or its code as text. Selected
 * text, or the text of the link at the cursor, stays and leads to the object.
 *
 * The link stores the address of the object in the ELN, so it works in both.
 */
export function RichTextObjectButton({
  editor,
  form: Form,
}: RichTextObjectButtonProps) {
  const [opened, setOpened] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function open() {
    // On a phone the button can be scrolled out of the toolbar.
    buttonRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    setOpened(true);
  }

  function close() {
    setOpened(false);
    editor.commands.focus();
  }

  function insert({ permId, code, name }: LinkedObject) {
    const target = getLinkTarget(editor);
    applyLink(editor, target, {
      text: target.text || name || code,
      href: elnObjectAddress(permId),
    });
    close();
  }

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      onDismiss={close}
      position="bottom-start"
      trapFocus
      withinPortal
    >
      <Popover.Target>
        <MantineEditor.Control
          data-toolbar-toggle
          ref={buttonRef}
          className={classes.control}
          aria-label="Link to object"
          title="Link to object"
          onClick={() => (opened ? close() : open())}
        >
          <ObjectIcon size={18} stroke={1.75} aria-hidden />
        </MantineEditor.Control>
      </Popover.Target>
      <Popover.Dropdown
        w={320}
        aria-label="Link to object"
        // The toolbar and the form around it have their own keys.
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Form onInsert={insert} />
      </Popover.Dropdown>
    </Popover>
  );
}
