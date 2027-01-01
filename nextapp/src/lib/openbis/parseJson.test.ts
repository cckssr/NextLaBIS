import { expect, it } from "vitest";

import { parseJson } from "./parseJson";

it("keeps every digit of large whole numbers", () => {
  expect(
    parseJson('{"a":[9007199254740993, 1, -9223372036854775808], "b": 2.5}'),
  ).toEqual({ a: ["9007199254740993", 1, "-9223372036854775808"], b: 2.5 });
});

it("leaves all other values as they are", () => {
  const text =
    '{"id":"20240101000000000-1","big":9007199254740991,"x":1.5e300}';
  expect(parseJson(text)).toEqual(JSON.parse(text));
  expect(parseJson("[0.12345678901234567, 1234567890123456789]")).toEqual([
    0.12345678901234567,
    "1234567890123456789",
  ]);
});
