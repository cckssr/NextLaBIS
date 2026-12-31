"use client";

import {
  Button,
  Group,
  Menu,
  Paper,
  Select,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconBraces, IconPlus, IconSitemap } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import {
  groupFields,
  typesIn,
  withProperties,
} from "@/lib/search/advanced/fieldList";
import {
  NEW_CONDITION,
  newGroup,
  pathId,
  swapItems,
  type QueryPath,
} from "@/lib/search/advanced/editQuery";
import { COMBINE_TIPS } from "@/lib/search/advanced/help";
import {
  MAX_DEPTH,
  QUERY_RELATIONS,
  relatedKind,
  type QueryGroup,
  type QueryNode,
  type QueryRelation,
} from "@/lib/search/advanced/queryTree";
import type { ChoiceSource, KindProperties } from "@/lib/search/model";
import type { FilterField } from "@/lib/search/searchFilters";
import { ConditionEditor } from "./ConditionEditor.client";
import { NodeActions } from "./NodeActions.client";

const COMBINE = [
  { value: "all", label: "all" },
  { value: "any", label: "any" },
  { value: "none", label: "none" },
] as const;

/** "a parent, child, or collection" */
const listOf = (relations: readonly string[]) =>
  new Intl.ListFormat("en", { type: "disjunction" }).format(relations);

/** What all groups of a search have in common. */
export interface QueryFormContext {
  fields: Record<TypedKind, FilterField[]>;
  /** All properties of a kind, once they are loaded. */
  properties: Partial<Record<TypedKind, KindProperties>>;
  /** What is wrong, by `pathId`. */
  mistakes: Record<string, string>;
  /** No more conditions are possible. */
  isFull: boolean;
  onLoadChoices?: (source: ChoiceSource) => void;
}

export interface QueryGroupEditorProps {
  group: QueryGroup;
  /** Of the entities around the group. */
  kind: TypedKind;
  /** Where it is; empty for the outermost one. */
  path?: QueryPath;
  context: QueryFormContext;
  /** Changes the node at a place, `null` removes it. */
  onChange: (path: QueryPath, node: QueryNode | null) => void;
  /** Before "all of these" of the outermost group. */
  children?: ReactNode;
  /** Buttons at the end of the first line. */
  actions?: ReactNode;
  /** The first condition has the focus at the start. */
  isFocused?: boolean;
  /** Another group around it has "none of these". */
  isExcluded?: boolean;
}

/**
 * A group of an advanced search: how many of its conditions have to match, the
 * conditions, and the groups in it. It can be about a relative of the results.
 *
 * Client Component: remembers what was just added, to give it the focus.
 */
export function QueryGroupEditor({
  group,
  kind,
  path = [],
  context,
  onChange,
  children,
  actions,
  isFocused = false,
  isExcluded = false,
}: QueryGroupEditorProps) {
  const { combine, relation, items } = group;
  const [added, setAdded] = useState<number | null>(isFocused ? 0 : null);
  const ownKind = relatedKind(kind, relation) ?? kind;
  const properties = context.properties[ownKind];
  const fields = groupFields(
    withProperties(context.fields[ownKind], properties),
    properties,
    typesIn(group),
  );
  const mistake = context.mistakes[pathId(path)];
  const isNegated = (!relation && isExcluded) !== (combine === "none");
  const isOutermost = path.length === 0;
  // openBIS cannot search for those that have no such parent.
  const relations = isNegated
    ? []
    : QUERY_RELATIONS.filter((id) => relatedKind(ownKind, id));

  const setItems = (next: QueryNode[]) =>
    onChange(path, { ...group, items: next });

  function add(node: QueryNode) {
    setAdded(items.length);
    setItems([...items, node]);
  }

  const combineSelect = (
    <Tooltip label={COMBINE_TIPS[combine]} withArrow>
      <Select
        size="xs"
        w={76}
        aria-label="How many have to match"
        allowDeselect={false}
        data={COMBINE}
        value={combine}
        onChange={(next) => next && onChange(path, { ...group, combine: next })}
      />
    </Tooltip>
  );

  const smallButton = {
    size: "compact-xs",
    variant: "subtle",
    disabled: context.isFull,
  } as const;

  const content = (
    <Stack gap="xs">
      {/* How the conditions belong together. */}
      <Group gap={6} wrap="nowrap" align="flex-start">
        <Group gap={6} flex={1}>
          {isOutermost ? (
            <>
              {children}
              {combineSelect}
              <Text size="sm">of these</Text>
            </>
          ) : relation ? (
            <>
              <Text size="sm">Has a</Text>
              <Select
                size="xs"
                w={110}
                aria-label="Related to"
                allowDeselect={false}
                data={QUERY_RELATIONS.filter((id) => relatedKind(kind, id))}
                value={relation}
                onChange={(next) =>
                  next &&
                  onChange(path, { ...group, relation: next as QueryRelation })
                }
              />
              {items.length > 0 && (
                <>
                  <Text size="sm">that matches</Text>
                  {combineSelect}
                  <Text size="sm">of these</Text>
                </>
              )}
            </>
          ) : (
            <>
              {combineSelect}
              <Text size="sm">of these match</Text>
            </>
          )}
        </Group>
        {actions}
      </Group>
      {mistake && (
        <Text size="xs" c="danger" role="alert">
          {mistake}
        </Text>
      )}
      {/* The conditions, and the groups in this one. */}
      {items.map((item, index) => {
        const ownPath = [...path, index];
        const key = pathId(ownPath);
        const actions = (
          <NodeActions
            node={item}
            isFirst={index === 0}
            isLast={index === items.length - 1}
            canGroup={path.length + 2 < MAX_DEPTH}
            canDuplicate={!context.isFull}
            onChange={(next) => onChange(ownPath, next)}
            onMove={(step) => setItems(swapItems(items, index, index + step))}
            onDuplicate={() => setItems(items.toSpliced(index, 0, item))}
          />
        );
        return item.type === "group" ? (
          <QueryGroupEditor
            key={key}
            group={item}
            kind={ownKind}
            path={ownPath}
            context={context}
            onChange={onChange}
            isFocused={index === added}
            isExcluded={isNegated}
            actions={actions}
          />
        ) : (
          <ConditionEditor
            key={key}
            condition={item}
            fields={fields}
            onChange={(next) => onChange(ownPath, next)}
            actions={actions}
            onLoadChoices={context.onLoadChoices}
            mistake={context.mistakes[key]}
            isFocused={index === added}
          />
        );
      })}
      {/* What can be added. */}
      <Group gap={4}>
        <Tooltip label="Add a condition to this group" withArrow>
          <Button
            {...smallButton}
            leftSection={<IconPlus size={14} aria-hidden />}
            onClick={() => add(NEW_CONDITION)}
          >
            Condition
          </Button>
        </Tooltip>
        {path.length + 1 < MAX_DEPTH && (
          <>
            <Tooltip
              label="Add conditions with their own all, any, or none"
              withArrow
            >
              <Button
                {...smallButton}
                leftSection={<IconBraces size={14} aria-hidden />}
                onClick={() => add(newGroup(combine))}
              >
                Group
              </Button>
            </Tooltip>
            {relations.length > 0 && (
              <Menu position="bottom-start">
                <Menu.Target>
                  <Tooltip
                    label={`Add conditions about a ${listOf(relations)}`}
                    withArrow
                  >
                    <Button
                      {...smallButton}
                      leftSection={<IconSitemap size={14} aria-hidden />}
                    >
                      Related
                    </Button>
                  </Tooltip>
                </Menu.Target>
                <Menu.Dropdown>
                  {relations.map((id) => (
                    <Menu.Item
                      key={id}
                      onClick={() => add(newGroup(combine, id))}
                    >
                      Has a {id} …
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            )}
          </>
        )}
      </Group>
    </Stack>
  );

  return (
    <Paper
      withBorder
      opacity={group.isOff ? 0.6 : undefined}
      role="group"
      aria-label={
        isOutermost ? "Conditions" : relation ? `Has a ${relation}` : "Group"
      }
      p={isOutermost ? "sm" : "xs"}
      bg={
        path.length % 2 === 1 ? "var(--mantine-color-default-hover)" : undefined
      }
    >
      {content}
    </Paper>
  );
}
