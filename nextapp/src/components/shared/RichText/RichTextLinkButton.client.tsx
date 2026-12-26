"use client";

import { Button, Group, Popover, Stack, TextInput } from "@mantine/core";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { IconLink } from "@tabler/icons-react";
import { useEditorState, type Editor } from "@tiptap/react";
import { useState } from "react";

import { parseHyperlinkInput } from "@/lib/properties/codecs/hyperlinkCodecs";
import classes from "./RichText.module.css";

export interface RichTextLinkButtonProps {
  editor: Editor;
  /** Tooltip with the shortcut. */
  title: string;
}

/**
 * Sets, changes, or removes the link of the selected text. Without a
 * selection, the address itself is inserted. Takes addresses like HYPERLINK
 * properties do, so `example.org` becomes `https://example.org`.
 */
export function RichTextLinkButton({ editor, title }: RichTextLinkButtonProps) {
  const [opened, setOpened] = useState(false);
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isLink = useEditorState({
    editor,
    selector: ({ editor }) => editor.isActive("link"),
  });

  function open() {
    const href: unknown = editor.getAttributes("link").href;
    setAddress(typeof href === "string" ? href : "");
    setError(null);
    setOpened(true);
  }

  function close() {
    setOpened(false);
    editor.commands.focus();
  }

  function remove() {
    editor.chain().extendMarkRange("link").unsetLink().run();
    close();
  }

  function apply() {
    // An address of the ELN itself, e.g. of another entry, stays as it is.
    const isUnchanged = address === editor.getAttributes("link").href;
    const parsed = parseHyperlinkInput(address);
    if (isUnchanged) return close();
    if (!parsed.ok) return setError(parsed.error);
    if (parsed.value === null) return remove();
    const href = parsed.value;
    if (editor.state.selection.empty && !isLink) {
      editor
        .chain()
        .insertContent({
          type: "text",
          text: address.trim(),
          marks: [{ type: "link", attrs: { href } }],
        })
        .run();
    } else {
      editor.chain().extendMarkRange("link").setLink({ href }).run();
    }
    close();
  }

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      onDismiss={close}
      position="bottom-start"
      trapFocus
      shadow="md"
      withinPortal
    >
      <Popover.Target>
        <MantineEditor.Control
          data-toolbar-toggle
          data-link-button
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
          {/* The address; Enter applies it. */}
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
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
              if (event.key !== "Enter") return;
              event.preventDefault();
              apply();
            }}
          />
          <Group gap="xs">
            <Button size="xs" onClick={apply}>
              Apply
            </Button>
            {isLink && (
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
