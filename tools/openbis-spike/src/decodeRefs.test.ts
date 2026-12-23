import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { decodeRefs } from "./decodeRefs.js";
import { SPIKE_ROOT } from "./rpc.js";

type Dto = Record<string, unknown>;

const load = (name: string): unknown => JSON.parse(readFileSync(join(SPIKE_ROOT, "captures/read", name), "utf8")).response.result;

test("object search with full fetch options: references become objects", () => {
  const { value, dangling, replaced } = decodeRefs(load("object-search-full.json") as { objects: Dto[] });
  assert.deepEqual(dangling, []);
  assert.ok(replaced > 0);

  for (const o of value.objects) {
    const registrator = o.registrator as Dto;
    assert.equal(typeof registrator, "object", `${o.code}: registrator`);
    assert.equal(registrator.userId, "admin");
    assert.equal(typeof o.type, "object", `${o.code}: type`);
    assert.equal(typeof o.registrationDate, "number", `${o.code}: dates stay epoch ms`);
  }

  const child = value.objects.find((o) => o.code === "SPIKE_CHILD")!;
  const parents = (child.parents as Dto[]).map((p) => p.code).sort();
  assert.deepEqual(parents, ["SPIKE_PARENT_1", "SPIKE_PARENT_2"]);

  const all = value.objects.find((o) => o.code === "SPIKE_OBJ_ALL")!;
  const props = all.properties as Record<string, unknown>;
  assert.deepEqual(props.SPIKE_ARRAY_INTEGER, [1, 2, 3], "property values are never decoded");
  const multi = (all.sampleProperties as Record<string, Dto[]>).SPIKE_SAMPLE_MULTI;
  assert.ok(multi.every((s) => typeof s === "object" && typeof s.code === "string"));
});

test("every read capture decodes without dangling references", () => {
  for (const file of readdirSync(join(SPIKE_ROOT, "captures/read"))) {
    const result = load(file);
    if (!result || typeof result !== "object") continue;
    assert.deepEqual(decodeRefs(result).dangling, [], file);
  }
});
