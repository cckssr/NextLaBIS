import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { parseCommentLog } from "@/lib/comments/commentLog";
import { addComment } from "./addComment";

const session = { baseUrl: "https://openbis.test", token: "token" };

const entry = (text: string) =>
  `<commentEntry date="1772000000000" person="anna">${text}</commentEntry>`;
const log = (...texts: string[]) => `<root>${texts.map(entry).join("")}</root>`;

/**
 * openBIS with one recorded collection, which gets a comment log.
 *
 * @param logs The stored value at each request for it; the last one stays
 * @returns The values that were written
 */
function stubOpenbis(
  version: string,
  code: string,
  logs: (string | undefined)[],
  { failAfterSaving = false } = {},
) {
  const { result } = JSON.parse(
    readFileSync(
      new URL(
        `../../../recordings/openbis-${version}/collection.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const [collection] = Object.values<{
    properties: Record<string, string | undefined>;
    modificationDate: number;
    type: { propertyAssignments: unknown[] };
  }>(result);
  collection.modificationDate = 1772000005000;
  // Instead of the recorded ones, which have a comment log already.
  collection.type.propertyAssignments = [
    {
      propertyType: {
        code,
        label: "Comments",
        dataType: "XML",
        managedInternally: true,
        metaData: {},
        vocabulary: null,
        sampleType: null,
        materialType: null,
      },
      mandatory: false,
      plugin: null,
    },
  ];

  const written: string[] = [];
  let reads = 0;
  vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) => {
    const { method, params } = JSON.parse(body);
    if (method === "getSessionInformation")
      return Response.json({
        result: { person: { "@type": "as.dto.person.Person", userId: "ben" } },
      });
    if (method.startsWith("get")) {
      if (written.length > 0 && failAfterSaving)
        return new Response("", { status: 502 });
      collection.properties[code] = logs[Math.min(reads++, logs.length - 1)];
      return Response.json({ result });
    }
    written.push(params[1][0].properties[code]);
    return Response.json({ result: null });
  });
  return written;
}

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["7", "XMLCOMMENTS"],
  ["20.10", "$XMLCOMMENTS"],
])("addComment, %s", (version, code) => {
  const add = (text = "New") => addComment(session, "COLLECTION", "1", text);

  it("adds to the comments that are there", async () => {
    const written = stubOpenbis(version, code, [log("Old")]);
    expect(await add("a < b")).toEqual({
      ok: true,
      modificationDate: 1772000005000,
    });
    expect(written).toHaveLength(1);
    expect(written[0].startsWith(`<root>${entry("Old")}`)).toBe(true);
    expect(parseCommentLog(written[0])).toMatchObject([
      { userId: "anna", text: "Old" },
      { userId: "ben", text: "a < b" },
    ]);
  });

  it("starts a log for the first comment", async () => {
    const written = stubOpenbis(version, code, [undefined]);
    expect((await add()).ok).toBe(true);
    expect(parseCommentLog(written[0])).toMatchObject([{ text: "New" }]);
  });

  it("keeps a comment that someone else adds at the same moment", async () => {
    const written = stubOpenbis(version, code, [
      log("Old"),
      log("Old", "Other"),
    ]);
    expect((await add()).ok).toBe(true);
    expect(written).toHaveLength(1);
    expect(parseCommentLog(written[0])?.map(({ text }) => text)).toEqual([
      "Old",
      "Other",
      "New",
    ]);
  });

  it("writes nothing to a value it does not understand", async () => {
    const written = stubOpenbis(version, code, ["<notes>Mine</notes>"]);
    expect((await add()).ok).toBe(false);
    expect(written).toEqual([]);
  });

  it("does not report a stored comment as failed", async () => {
    stubOpenbis(version, code, [log("Old")], { failAfterSaving: true });
    expect(await add()).toEqual({ ok: true, modificationDate: null });
  });
});

it("says that a type has no comments", async () => {
  const written = stubOpenbis("7", "OTHER", [undefined]);
  expect(await addComment(session, "COLLECTION", "1", "New")).toMatchObject({
    ok: false,
  });
  expect(written).toEqual([]);
});
