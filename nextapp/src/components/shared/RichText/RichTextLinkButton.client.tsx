"use client";

import { Button, Group, Popover, Stack, TextInput } from "@mantine/core";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { IconLink } from "@tabler/icons-react";
import { useEditorState, type Editor } from "@tiptap/react";
import { useRef, useState, type KeyboardEvent } from "react";

import { parseHyperlinkInput } from "@/lib/properties/codecs/hyperlinkCodecs";
import { toStoredAddress } from "@/lib/richText/objectLink";
import classes from "./RichText.module.css";
import {
  applyLink,
  getLinkTarget,
  removeLink,
  type LinkTarget,
} from "./richTextLink";

export interface RichTextLinkButtonProps {
  editor: Editor;
  /** Tooltip with the shortcut. */
  title: string;
}

/**
 * Sets, changes, or removes a link: its text and its address. Applies to the
 * link at the cursor or to the selected text; without either, a new link is
 * inserted. Takes addresses like HYPERLINK properties do, so `example.org`
 * becomes `https://example.org`. The address of an object page of this app is
 * stored as the one in the ELN (`toStoredAddress`).
 */
export function RichTextLinkButton({ editor, title }: RichTextLinkButtonProps) {
  const [opened, setOpened] = useState(false);
  const [target, setTarget] = useState<LinkTarget | null>(null);
  const [text, setText] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isLink = useEditorState({
    editor,
    selector: ({ editor }) => editor.isActive("link"),
  });

  const buttonRef = useRef<HTMLButtonElement>(null);

  function open() {
    // On a phone the button can be scrolled out of the toolbar.
    buttonRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const found = getLinkTarget(editor);
    setTarget(found);
    setText(found.text ?? "");
    setAddress(found.href);
    setError(null);
    setOpened(true);
  }

  function close() {
    setOpened(false);
    editor.commands.focus();
  }

  function remove() {
    if (target) removeLink(editor, target);
    close();
  }

  function apply() {
    if (!target) return;
    // An address of the ELN itself, e.g. of another entry, stays as it is.
    const isSameAddress = address !== "" && address === target.href;
    const parsed = isSameAddress
      ? { ok: true as const, value: address }
      : parseHyperlinkInput(address);
    if (!parsed.ok) return setError(parsed.error);
    if (parsed.value === null) {
      if (target.href !== "") return remove();
      return setError("Enter a web address");
    }
    // Only spaces around a new text are a mistake.
    const newText = text === target.text ? text : text.trim();
    if (!isSameAddress || newText !== (target.text ?? "")) {
      const href = toStoredAddress(parsed.value, location.origin);
      applyLink(editor, target, { text: newText, href });
    }
    close();
  }

  /** Enter applies the link, Escape closes the form. */
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") close();
    if (event.key !== "Enter") return;
    event.preventDefault();
    apply();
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
          data-link-button
          ref={buttonRef}
          className={classes.control}
          aria-label="Link"
          title={title}
          active={isLink}
          onClick={() => (opened ? close() : open())}
        >
          <IconLink size={18} stroke={1.75} aria-hidden />
        </MantineEditor.Control>
      </Popover.Target>
      <Popover.Dropdown
        // The toolbar and the form around it have their own keys.
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Stack gap="xs" w={260}>
          {/* The text; not shown if it is more than one line of text. */}
          {target?.text !== null && (
            <TextInput
              label="Text"
              placeholder="Same as the address"
              autoComplete="off"
              value={text}
              onChange={(event) => setText(event.currentTarget.value)}
              onKeyDown={handleKeyDown}
            />
          )}
          {/* The address. */}
          <TextInput
            label="Web address"
            placeholder="e.g. www.example.org"
            inputMode="url"
            autoComplete="off"
            data-autofocus
            value={address}
            error={error}
            onChange={(event) => {
              setAddress(event.currentTarget.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
          />
          <Group gap="xs">
            <Button size="xs" onClick={apply}>
              Apply
            </Button>
            {target?.href && (
              <Button size="xs" variant="default" onClick={remove}>
                Remove link
              </Button>
            )}
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
