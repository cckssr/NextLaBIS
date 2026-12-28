import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { EntityPatch } from "@/lib/entities/entityPatch";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { updateEntity } from "./updateEntity";

const session = { baseUrl: "https://openbis.test", token: "token" };

/** Every DTO of a request has a number, which says nothing. */
const withoutIds = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (key, v) => (key === "@id" ? undefined : v)),
  );

/**
 * Saves a patch while openBIS answers with a recording.
 *
 * @returns The result, and the update as it was sent, if there was one
 */
async function save(
  recording: string,
  kind: OpenbisEntityKind,
  patch: EntityPatch,
) {
  const file = new URL(
    `../../../recordings/${recording}.json`,
    import.meta.url,
  );
  const stored = readFileSync(file, "utf8");
  const updates: unknown[] = [];
  vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) => {
    const { method, params } = JSON.parse(body);
    if (method.startsWith("get")) return new Response(stored);
    updates.push([method, withoutIds(params[1])]);
    return Response.json({ result: null });
  });
  const result = await updateEntity(session, kind, "1", patch);
  expect(updates.length).toBeLessThanOrEqual(1);
  return { result, update: updates[0] };
}

const permId = (id: string) => ({
  "@type": "as.dto.sample.id.SamplePermId",
  permId: id,
});

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["7", "NAME"],
  ["20.10", "$NAME"],
])("updateEntity, %s", (version, nameCode) => {
  const object = `openbis-${version}/object-named-1`;

  it("sends only the changed properties", async () => {
    const { result, update } = await save(object, "OBJECT", {
      properties: { [nameCode]: "New name" },
      before: { [nameCode]: "First named object" },
    });
    expect(result).toEqual({ ok: true });
    expect(update).toEqual([
      "updateSamples",
      [
        {
          "@type": "as.dto.sample.update.SampleUpdate",
          sampleId: permId("1"),
          properties: { [nameCode]: "New name" },
        },
      ],
    ]);
  });

  it("writes nothing over a change of someone else", async () => {
    const { result, update } = await save(object, "OBJECT", {
      properties: { [nameCode]: "New name" },
      before: { [nameCode]: "Older name" },
      parents: { add: ["2"], remove: [] },
    });
    expect(result).toEqual({
      ok: false,
      propertyConflicts: { [nameCode]: "First named object" },
    });
    expect(update).toBeUndefined();
  });

  it("sees no conflict if both chose the same value", async () => {
    const { result } = await save(object, "OBJECT", {
      properties: { [nameCode]: "First named object" },
      before: { [nameCode]: "Older name" },
    });
    expect(result).toEqual({ ok: true });
  });

  it("adds and removes parents without the whole list", async () => {
    const { update } = await save(object, "OBJECT", {
      parents: { add: ["2"], remove: ["3", "4"] },
      children: { add: [], remove: ["5"] },
    });
    const list = (...actions: [string, string[]][]) => ({
      "@type": "as.dto.common.update.IdListUpdateValue",
      actions: actions.map(([action, ids]) => ({
        "@type": `as.dto.common.update.ListUpdateAction${action}`,
        items: ids.map(permId),
      })),
    });
    expect(update).toEqual([
      "updateSamples",
      [
        {
          "@type": "as.dto.sample.update.SampleUpdate",
          sampleId: permId("1"),
          parentIds: list(["Remove", ["3", "4"]], ["Add", ["2"]]),
          childIds: list(["Remove", ["5"]]),
        },
      ],
    ]);
  });
});

describe("updateEntity, description", () => {
  const project = "openbis-7/project";
  const answer = readFileSync(
    new URL(`../../../recordings/${project}.json`, import.meta.url),
    "utf8",
  );
  const [{ description: stored }] = Object.values(
    JSON.parse(answer).result as Record<string, { description: string | null }>,
  );

  it("cleans it as the ELN does", async () => {
    const { update } = await save(project, "PROJECT", {
      description: "<p>Text<script>alert(1)</script> <b>open</p>",
      before: { DESCRIPTION: stored },
    });
    expect(update).toMatchObject([
      "updateProjects",
      [
        {
          description: {
            "@type": "as.dto.common.update.FieldUpdateValue",
            isModified: true,
            value: "<p>Text <b>open</b></p>",
          },
        },
      ],
    ]);
  });

  it("refuses images inside the text", async () => {
    const { result, update } = await save(project, "PROJECT", {
      description: '<p><img src="data:image/png;base64,AAAA"></p>',
      before: { DESCRIPTION: stored },
    });
    expect(result).toMatchObject({
      propertyErrors: { DESCRIPTION: expect.stringContaining("images") },
    });
    expect(update).toBeUndefined();
  });

  it("finds a change by someone else", async () => {
    const { result } = await save(project, "PROJECT", {
      description: "<p>New</p>",
      before: { DESCRIPTION: "<p>Other</p>" },
    });
    expect(result).toEqual({
      ok: false,
      propertyConflicts: { DESCRIPTION: stored },
    });
  });
});
