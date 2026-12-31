"use client";

import { Text } from "@mantine/core";
import { Fragment, type ReactNode } from "react";

import {
  comparisonLabel,
  describeValues,
} from "@/lib/search/advanced/comparisons";
import {
  relatedKind,
  type Condition,
  type QueryGroup,
  type QueryNode,
} from "@/lib/search/advanced/queryTree";
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type { FilterField } from "@/lib/search/searchFilters";

export interface QuerySentenceProps {
  kind: TypedKind;
  tree: QueryGroup;
  fieldsOf: (kind: TypedKind) => readonly FilterField[];
}

/**
 * An advanced search as a sentence, with brackets around each group. It says
 * what is easy to miss: that "not" also finds what has no value.
 */
export function QuerySentence({ kind, tree, fieldsOf }: QuerySentenceProps) {
  function toText(node: QueryNode, ofKind: TypedKind): ReactNode {
    if (node.type === "condition")
      return conditionText(
        node,
        fieldsOf(ofKind).find(({ id }) => id === node.field),
      );
    const { relation, combine, items } = node;
    const ownKind = relatedKind(ofKind, relation) ?? ofKind;
    if (relation && items.length === 0) return `has a ${relation}`;
    return (
      <>
        {relation && `has a ${relation} `}
        {combine === "none" && <b>not </b>}({joined(node, ownKind)})
      </>
    );
  }

  const joined = ({ combine, items }: QueryGroup, ofKind: TypedKind) =>
    items
      .filter(({ isOff }) => !isOff)
      .map((item, index) => (
        <Fragment key={index}>
          {index > 0 && <b> {combine === "all" ? "and" : "or"} </b>}
          {toText(item, ofKind)}
        </Fragment>
      ));

  return (
    <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
      {`${{ OBJECT: "Objects", COLLECTION: "Collections", DATASET: "Datasets" }[kind]} where `}
      {tree.combine === "none" ? toText(tree, kind) : joined(tree, kind)}
    </Text>
  );
}

function conditionText(condition: Condition, field: FilterField | undefined) {
  if (!field) return condition.field;
  const canBeMissing =
    condition.isNot && condition.operator !== "empty" && field.propertyType;
  return [
    field.label,
    comparisonLabel(field, condition),
    describeValues(field, condition),
    canBeMissing ? "(or is empty)" : "",
  ]
    .filter(Boolean)
    .join(" ");
}
