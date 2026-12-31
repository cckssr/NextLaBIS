"use client";

import { Button, Group, Select, Stack, Text, Tooltip } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";

import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import {
  checkQuery,
  FIRST_CONDITION,
  replaceAt,
} from "@/lib/search/advanced/editQuery";
import { withProperties } from "@/lib/search/advanced/fieldList";
import { formatQuery, parseQuery } from "@/lib/search/advanced/queryText";
import {
  conditionsOf,
  EMPTY_GROUP,
  MAX_CONDITIONS,
  relatedKind,
  type QueryGroup,
} from "@/lib/search/advanced/queryTree";
import type {
  AdvancedForm,
  KindProperties,
  LoadFilterChoices,
  LoadKindProperties,
} from "@/lib/search/model";
import { useFilterChoices } from "../useFilterChoices";
import { SearchHelpButton } from "../SearchHelpButton.client";
import { AdvancedTips } from "./AdvancedTips.client";
import { QueryGroupEditor } from "./QueryGroupEditor.client";
import { QuerySentence } from "./QuerySentence.client";

const KINDS: { value: TypedKind; label: string }[] = [
  { value: "OBJECT", label: "Objects" },
  { value: "COLLECTION", label: "Collections" },
  { value: "DATASET", label: "Datasets" },
];

const FIRST_TREE: QueryGroup = { ...EMPTY_GROUP, items: [FIRST_CONDITION] };

/** Nobody wants to start with nothing. */
const toDraft = (tree: QueryGroup) =>
  tree.items.length > 0 ? tree : FIRST_TREE;

/** The kinds that the conditions are about. */
function kindsIn(kind: TypedKind, { items }: QueryGroup): TypedKind[] {
  const others = items.flatMap((item) => {
    const own = item.type === "group" ? relatedKind(kind, item.relation) : null;
    return item.type === "group" && own ? kindsIn(own, item) : [];
  });
  return [...new Set([kind, ...others])];
}

export interface AdvancedSearchProps {
  kind: TypedKind;
  /** The search that is shown; a new one replaces what is in the form. */
  form: AdvancedForm;
  isLoading?: boolean;
  /** The tree is as `parseQuery` reads it. */
  onSearch: (kind: TypedKind, tree: QueryGroup) => void;
  onLoadChoices: LoadFilterChoices;
  onLoadProperties: LoadKindProperties;
}

/**
 * The form for an advanced search. It searches with the button or Enter,
 * because each search costs the server time, and half a condition finds nothing.
 *
 * Client Component: keeps what is entered, and loads what the fields offer.
 */
export function AdvancedSearch({
  kind: shownKind,
  form,
  isLoading = false,
  onSearch,
  onLoadChoices,
  onLoadProperties,
}: AdvancedSearchProps) {
  const [tree, setTree] = useState(() => toDraft(form.tree));
  const [kind, setKind] = useState(shownKind);
  const [mistakes, setMistakes] = useState<Record<string, string>>({});
  /** The start of the form, to put the focus into the new first condition. */
  const [round, setRound] = useState(0);
  const { loadChoices, withChoices } = useFilterChoices(onLoadChoices);
  const [properties, setProperties] = useState<
    Partial<Record<TypedKind, KindProperties>>
  >({});
  const [hasFailed, setHasFailed] = useState(false);

  // The back button and links change the search. What was sent from here is
  // there already, and the user may have gone on.
  const shown = `${shownKind} ${formatQuery(form.tree)}`;
  const [known, setKnown] = useState(shown);
  const [sent, setSent] = useState<string | null>(null);
  if (shown !== known) {
    setKnown(shown);
    setSent(null);
    if (shown !== sent) {
      setTree(toDraft(form.tree));
      setKind(shownKind);
      setMistakes({});
    }
  }

  function send(next: QueryGroup) {
    setSent(`${kind} ${formatQuery(next)}`);
    onSearch(kind, next);
  }

  const kinds = kindsIn(kind, tree);
  const load = useEffectEvent(async () => {
    const missing = kinds.filter((ofKind) => !properties[ofKind]);
    const found = await Promise.all(
      missing.map((ofKind) => onLoadProperties(ofKind).catch(() => null)),
    );
    setHasFailed(found.includes(null));
    setProperties((old) => ({
      ...old,
      ...Object.fromEntries(
        missing.flatMap((ofKind, i) => (found[i] ? [[ofKind, found[i]]] : [])),
      ),
    }));
  });
  const kindsId = kinds.toSorted().join();
  useEffect(() => void load(), [kindsId]);

  const fields = {
    OBJECT: form.fields.OBJECT.map(withChoices),
    COLLECTION: form.fields.COLLECTION.map(withChoices),
    DATASET: form.fields.DATASET.map(withChoices),
  };
  const fieldsOf = (ofKind: TypedKind) =>
    withProperties(fields[ofKind], properties[ofKind]);
  const checked = checkQuery(kind, tree, fieldsOf);

  function change(next: QueryGroup) {
    setTree(next);
    // They are for the places of the tree before.
    setMistakes({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The search as a whole can be too long.
    const { error } = parseQuery(formatQuery(checked.tree));
    setMistakes({ ...(error && { "": error }), ...checked.mistakes });
    if (error || Object.keys(checked.mistakes).length > 0) return;
    send(checked.tree);
  }

  function clear() {
    change(FIRST_TREE);
    setRound(round + 1);
    send(EMPTY_GROUP);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="xs">
        {/* The conditions. */}
        <QueryGroupEditor
          key={round}
          group={tree}
          kind={kind}
          context={{
            fields,
            properties,
            mistakes,
            isFull: conditionsOf(tree).length >= MAX_CONDITIONS,
            onLoadChoices: loadChoices,
          }}
          onChange={(path, node) =>
            change(
              path.length > 0
                ? replaceAt(tree, path, node)
                : node?.type === "group"
                  ? node
                  : FIRST_TREE,
            )
          }
          actions={
            <SearchHelpButton label="How to build a search" width={360}>
              <AdvancedTips />
            </SearchHelpButton>
          }
          isFocused={round > 0 || form.tree.items.length === 0}
        >
          <Text size="sm">Find</Text>
          <Select
            size="xs"
            w={124}
            aria-label="What to find"
            allowDeselect={false}
            data={KINDS}
            value={kind}
            onChange={(next) => {
              if (!next) return;
              setKind(next);
              setMistakes({});
            }}
          />
          <Text size="sm">that match</Text>
        </QueryGroupEditor>
        {hasFailed && (
          <Text size="sm" c="warning" role="alert">
            The list of properties could not be loaded.
          </Text>
        )}
        {/* The same in words, as soon as it is complete. */}
        {checked.tree.items.length > 0 &&
          Object.keys(checked.mistakes).length === 0 && (
            <QuerySentence
              kind={kind}
              tree={checked.tree}
              fieldsOf={fieldsOf}
            />
          )}
        <Group gap="xs">
          <Button
            type="submit"
            size="sm"
            loading={isLoading}
            leftSection={<IconSearch size={16} aria-hidden />}
          >
            Search
          </Button>
          <Tooltip label="Start again without conditions" withArrow>
            <Button size="sm" variant="default" onClick={clear}>
              Clear
            </Button>
          </Tooltip>
          {conditionsOf(tree).length >= MAX_CONDITIONS && (
            <Text size="sm" c="dimmed">
              A search can have {MAX_CONDITIONS} conditions.
            </Text>
          )}
        </Group>
      </Stack>
    </form>
  );
}
