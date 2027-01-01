"use client";

import { Group, Select, Text, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import type { TypeScope } from "@/lib/masterdata/filterTypes";

const SCOPE_LABELS: Record<TypeScope, string> = {
  all: "All",
  own: "Without internal",
  unused: "Unused",
};

export interface TypeListFilterProps {
  /** What the text is compared with, e.g. "Code or description". */
  placeholder: string;
  /** Text at the start; the field keeps its own. */
  defaultText: string;
  onTextChange: (text: string) => void;
  scope: TypeScope;
  /** Choices for `scope`; without any, there is no field for it. */
  scopes?: readonly TypeScope[];
  onScopeChange: (scope: TypeScope) => void;
  /** Number of types left, e.g. "12 types". */
  result: string;
  /** More fields of the list. */
  children?: ReactNode;
}

/** Fields above a list of types that say which of them it shows. */
export function TypeListFilter({
  placeholder,
  defaultText,
  onTextChange,
  scope,
  scopes = [],
  onScopeChange,
  result,
  children,
}: TypeListFilterProps) {
  const [text, setText] = useState(defaultText);
  return (
    <Group gap="sm">
      {/* Text that the types contain. */}
      <TextInput
        type="search"
        aria-label="Filter"
        placeholder={placeholder}
        leftSection={<IconSearch size={16} aria-hidden />}
        value={text}
        onChange={(event) => {
          setText(event.currentTarget.value);
          onTextChange(event.currentTarget.value);
        }}
        flex="1 1 240px"
      />
      {children}
      {/* Internal or unused types. */}
      {scopes.length > 0 && (
        <Select
          aria-label="Which types"
          data={scopes.map((value) => ({ value, label: SCOPE_LABELS[value] }))}
          value={scope}
          onChange={(value) => value && onScopeChange(value as TypeScope)}
          allowDeselect={false}
          w={170}
        />
      )}
      <Text size="sm" c="dimmed" role="status">
        {result}
      </Text>
    </Group>
  );
}
