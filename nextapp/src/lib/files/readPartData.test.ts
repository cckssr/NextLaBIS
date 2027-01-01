import { expect, it } from "vitest";

import { readPartData } from "./readPartData";
import { PART_SIZE } from "./uploadParams";

const requestWith = (body?: BodyInit) =>
  new Request("http://x", { method: "PUT", body });

it("reads a part, also an empty one", async () => {
  expect(String(await readPartData(requestWith("abc")))).toBe("abc");
  expect(await readPartData(requestWith())).toHaveLength(0);
  const full = new Uint8Array(PART_SIZE);
  expect(await readPartData(requestWith(full))).toHaveLength(PART_SIZE);
});

it("stops at the size of a part, whatever the header says", async () => {
  const large = new Uint8Array(PART_SIZE + 1);
  expect(await readPartData(requestWith(large))).toBeNull();
  const request = requestWith("abc");
  request.headers.set("content-length", String(PART_SIZE + 1));
  expect(await readPartData(request)).toBeNull();
});
