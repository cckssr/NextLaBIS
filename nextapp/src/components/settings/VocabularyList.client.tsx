"use client";

import { Button, Group, Stack, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo } from "react";

import { SortableTable } from "@/components/shared/SortableTable/SortableTable.client";
import { filterTypes, parseTypeScope } from "@/lib/masterdata/filterTypes";
import { editTermsHref, vocabularyHref } from "@/lib/masterdata/typeHref";
import { requestNewVocabulary } from "@/lib/masterdata/typeRequests";
import type { VocabularySummary } from "@/lib/masterdata/vocabulary";
import { formatCount } from "@/lib/utils/pluralize";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";
import { VocabularyDialog } from "./VocabularyDialog.client";

export interface VocabularyListProps {
  vocabularies: readonly VocabularySummary[];
  /** The user is an administrator of the server. @default false */
  canManage?: boolean;
  /** By default the server creates it. */
  onCreate?: typeof requestNewVocabulary;
}

const COLUMNS = [
  { key: "code", label: "Code", linkKey: "href" },
  { key: "description", label: "Description", width: "45%" },
  { key: "termCount", label: "Terms", minWidth: 90 },
  { key: "usageCount", displayKey: "usage", label: "Used in", minWidth: 150 },
];

/** All vocabularies of the server, each a link to its page. */
export function VocabularyList({
  vocabularies,
  canManage = false,
  onCreate = requestNewVocabulary,
}: VocabularyListProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  const scope = parseTypeScope(address.get("show"));
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);

  const rows = useMemo(
    () =>
      filterTypes(vocabularies, shownText, scope).map((vocabulary) => ({
        code: vocabulary.code,
        description: vocabulary.description ?? "",
        termCount: vocabulary.termCount,
        usageCount: vocabulary.usageCount,
        usage: vocabulary.usageCount
          ? formatCount(vocabulary.usageCount, "property type")
          : "–",
        href: vocabularyHref(vocabulary.code),
      })),
    [vocabularies, shownText, scope],
  );

  return (
    <Stack gap="md">
      {/* What the list shows, and a new one. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Vocabularies
        </Title>
        {canManage && (
          <Button
            leftSection={<IconPlus size={16} aria-hidden />}
            onClick={dialog.open}
          >
            New vocabulary
          </Button>
        )}
      </Group>
      <TypeListFilter
        placeholder="Code or description"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        scope={scope}
        scopes={["all", "own", "unused"]}
        onScopeChange={(value) =>
          address.set("show", value === "all" ? "" : value)
        }
        result={
          rows.length === 1 ? "1 vocabulary" : `${rows.length} vocabularies`
        }
      />
      <SortableTable
        data={rows}
        columns={COLUMNS}
        rowKey="code"
        showSearch={false}
        emptyMessage="No vocabulary matches the filter"
      />
      {canManage && (
        <VocabularyDialog
          opened={opened}
          onClose={dialog.close}
          onSubmit={onCreate}
          onDone={(code) => router.push(editTermsHref(code))}
        />
      )}
    </Stack>
  );
}
