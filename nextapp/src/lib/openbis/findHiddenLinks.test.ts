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
  expect(await find(entries)).toEqual({ [code]: HIDDEN_LINK_ERRORS.hidden(2) });
});

it("checks also when the property is cleared", async () => {
  expect(await find([entry("C")], { [code]: null })).toEqual({
    [code]: HIDDEN_LINK_ERRORS.hidden(1),
  });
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
