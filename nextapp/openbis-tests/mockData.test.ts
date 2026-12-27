import { isDeepStrictEqual } from "node:util";
import { afterAll, beforeAll, expect, it } from "vitest";

import type { Ref } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import type { RawPropertyValue } from "@/lib/properties/model";
import { createPlan } from "../openbis-seed/seedOpenbis";
import { connect } from "./connection";

let session: OpenbisSession;
beforeAll(async () => {
  session = await connect();
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

it("reads the objects of seed-openbis as the mocks have them", async ({
  skip,
}) => {
  const { entities } = await createPlan(session);
  const objects = entities.filter(({ kind }) => kind === "OBJECT");

  const answer = await callOpenbis<
    Record<
      string,
      {
        permId: Ref<{ permId: string }>;
        identifier: Ref<{ identifier: string }>;
      }
    >
  >(session, "getSamples", [
    objects.map(({ identifier }) =>
      dto("sample.id.SampleIdentifier", { identifier }),
    ),
    dto("sample.fetchoptions.SampleFetchOptions"),
  ]);
  const reader = createDtoReader(answer);
  const permIds = new Map(
    Object.values(answer).map((o) => [
      reader.read(o.identifier).identifier,
      reader.read(o.permId).permId,
    ]),
  );
  if (permIds.size === 0) skip("The server has no mock data");

  const problems: string[] = [];
  const queue = [...objects];
  const check = async (planned: (typeof objects)[number]) => {
    const { identifier } = planned;
    const overview = await fetchObjectOverview(
      session,
      permIds.get(identifier) ?? identifier,
    );
    if (!overview) {
      problems.push(`${identifier} is missing`);
      return;
    }
    const { object, assignments, parents, container } = overview;
    const compare = (name: string, actual: unknown, expected: unknown) => {
      if (!isDeepStrictEqual(actual, expected))
        problems.push(
          `${identifier}, ${name}: the mock has ${JSON.stringify(expected)}, openBIS ${JSON.stringify(actual)}`,
        );
    };

    compare("type", object.type.code, planned.typeCode);
    compare("collection", object.collection?.identifier, planned.collection);
    compare("container", container?.identifier, planned.container);
    compare(
      "parents",
      parents.map((parent) => parent.identifier).sort(),
      [...planned.parents].sort(),
    );
    const values = { ...planned.properties, ...planned.computed };
    compare(
      "properties with a value",
      Object.keys(object.properties).sort(),
      Object.keys(values).sort(),
    );
    for (const { propertyType } of assignments) {
      const value = values[propertyType.code];
      if (value === undefined) continue;
      // The plan names objects by identifier, openBIS answers with permIds.
      const toPermId = (id: unknown) => permIds.get(String(id)) ?? "";
      const expected: RawPropertyValue =
        propertyType.dataType !== "OBJECT"
          ? value
          : Array.isArray(value)
            ? value.map(toPermId)
            : toPermId(value);
      const actual = object.properties[propertyType.code];
      // The same number can be written in several ways, e.g. `595` and `595.0`.
      const codec = getPropertyCodec(propertyType);
      const read = (raw: RawPropertyValue = null) =>
        codec ? codec.parse(raw) : [raw].flat(2).map(String);
      if (!isDeepStrictEqual(read(actual), read(expected)))
        compare(propertyType.code, actual, expected);
    }
  };
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift())
        await check(next);
    }),
  );
  expect(problems).toEqual([]);
});
