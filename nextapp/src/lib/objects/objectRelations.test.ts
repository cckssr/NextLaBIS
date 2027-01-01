import { describe, expect, it } from "vitest";

import { DRAFT_MAX_AGE_MS } from "@/lib/drafts/draftAge";
import type { RelatedObject } from "./model";
import {
  NO_RELATION_CHANGES,
  parseRelationDraft,
  planRelationRestore,
  RELATION_DRAFT_VERSION,
  toRelationPatch,
  type RelationChanges,
  type RelationDraft,
} from "./objectRelations";

const NOW = Date.parse("2026-03-01T12:00:00Z");

const object = (permId: string): RelatedObject => ({
  permId,
  code: permId,
  identifier: `/SPACE/${permId}`,
  objectTypeCode: "XRD",
  locked: false,
});

const draftOf = (relation: RelationChanges): RelationDraft => ({
  version: RELATION_DRAFT_VERSION,
  savedAt: NOW,
  relation,
});

describe("toRelationPatch", () => {
  it("has only the changes", () => {
    expect(toRelationPatch(NO_RELATION_CHANGES)).toBeUndefined();
    expect(toRelationPatch({ added: [object("A")], removed: ["B"] })).toEqual({
      add: ["A"],
      remove: ["B"],
    });
  });
});

describe("parseRelationDraft", () => {
  const draft = draftOf({ added: [], removed: ["B"] });

  it("accepts a draft of this version", () => {
    expect(parseRelationDraft(draft, NOW)).toBe(draft);
  });

  it.each([
    undefined,
    null,
    {},
    { ...draft, version: 99 },
    { ...draft, relation: { added: [] } },
    { ...draft, savedAt: NOW - DRAFT_MAX_AGE_MS - 1 },
  ])("ignores %j", (value) => {
    expect(parseRelationDraft(value, NOW)).toBeNull();
  });
});

describe("planRelationRestore", () => {
  it("drops changes someone else has made since", () => {
    const draft = draftOf({
      added: [object("A"), object("B")],
      removed: ["C", "D"],
    });
    expect(planRelationRestore(["B", "C"], draft)).toEqual({
      added: [object("A")],
      removed: ["C"],
    });
    expect(planRelationRestore(["A", "B"], draft)).toBeNull();
  });
});
