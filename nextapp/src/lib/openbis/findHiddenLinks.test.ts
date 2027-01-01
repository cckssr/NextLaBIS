import { expect, it, vi } from "vitest";

import type { HistoryEntry } from "@/lib/history/model";
import { magnetometryType } from "@/lib/mocks/objectTypes/magnetometry";
import type { RawPropertyValue } from "@/lib/properties/model";
import { fetchHistory } from "./fetchHistory";
import { findHiddenLinks, HIDDEN_LINK_ERRORS } from "./findHiddenLinks";
import { OpenbisError } from "./OpenbisError";

vi.mock("./fetchHistory", () => ({ fetchHistory: vi.fn() }));

const code = "MAGNETOMETRY.MEASURED_OBJECTS";

const entry = (value: string, to: number | null = null): HistoryEntry => ({
  type: "value",
  code,
  value,
  from: 1,
  to,
  author: null,
});

const hidden = (reference: string) => ({ reference, from: 1, author: null });

function find(
  entries: HistoryEntry[],
  changed: Record<string, RawPropertyValue> = { [code]: ["A"] },
) {
  vi.mocked(fetchHistory)
    .mockReset()
    .mockResolvedValue({ entries } as Awaited<ReturnType<typeof fetchHistory>>);
  return findHiddenLinks({ baseUrl: "", token: "" }, "OBJECT", "1", {
    assignments: magnetometryType.assignments,
    values: { [code]: ["A", "B"] },
    changed,
  });
}

it("finds nothing if every current link is visible", async () => {
  expect(await find([entry("A"), entry("B"), entry("C", 2)])).toBeNull();
});

it("counts each hidden object once", async () => {
  // An object restored from the trash can have two entries. One in the trash
  // has a number instead of its permId.
  const entries = [entry("A"), entry("B"), entry("C"), entry("C"), entry("8")];
  expect(await find(entries)).toEqual({
    [code]: HIDDEN_LINK_ERRORS.hidden([hidden("C"), hidden("8")]),
  });
});

it("checks also when the property is cleared", async () => {
  expect(await find([entry("C")], { [code]: null })).toEqual({
    [code]: HIDDEN_LINK_ERRORS.hidden([hidden("C")]),
  });
});

it("protects a single object that looks unset", async () => {
  const single = "INSTRUMENT";
  const assignments = magnetometryType.assignments
    .filter(({ propertyType }) => propertyType.code === code)
    .map((assignment) => ({
      ...assignment,
      propertyType: {
        ...assignment.propertyType,
        code: single,
        multiValue: false,
      },
    }));
  const find = (stored: string | null) =>
    findHiddenLinks({ baseUrl: "", token: "" }, "OBJECT", "1", {
      assignments,
      values: { [single]: stored },
      changed: { [single]: "A" },
    });
  vi.mocked(fetchHistory)
    .mockReset()
    .mockResolvedValue({
      entries: [{ ...entry("C"), code: single }],
    } as Awaited<ReturnType<typeof fetchHistory>>);

  expect(await find(null)).toEqual({
    [single]: HIDDEN_LINK_ERRORS.hidden([hidden("C")]),
  });
  // A value that the user sees hides no other, so no history is needed.
  vi.mocked(fetchHistory).mockClear();
  expect(await find("B")).toBeNull();
  expect(fetchHistory).not.toHaveBeenCalled();
});

it("loads no history for other properties", async () => {
  expect(await find([entry("C")], { OTHER: "x" })).toBeNull();
  expect(fetchHistory).not.toHaveBeenCalled();
});

it("refuses to save if the history does not load", async () => {
  vi.mocked(fetchHistory).mockRejectedValue(new OpenbisError("server", "NPE"));
  expect(
    await findHiddenLinks({ baseUrl: "", token: "" }, "OBJECT", "1", {
      assignments: magnetometryType.assignments,
      values: {},
      changed: { [code]: ["A"] },
    }),
  ).toEqual({ [code]: HIDDEN_LINK_ERRORS.unknown });
});

it("names what openBIS tells about a hidden object", () => {
  const from = Date.parse("2026-02-12T10:00:00Z");
  const author = { userId: "anna", firstName: "Anna", lastName: "Li" };
  const [noAccess, trash] = ["20260110101500018-7018", "8"].map(
    (reference) => ({ reference, from, author }),
  );
  expect(HIDDEN_LINK_ERRORS.hidden([noAccess, trash])).toBe(
    "Not possible, because saving would remove the links to objects hidden from you: 20260110101500018-7018 (no access), an object in the trash (linked on 2026-02-12 by Anna Li).",
  );
  expect(HIDDEN_LINK_ERRORS.hidden(Array(5).fill(noAccess))).toMatch(
    /, and 2 more\.$/,
  );
});
