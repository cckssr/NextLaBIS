import { afterAll, beforeAll, expect, it } from "vitest";

import { TYPE_KINDS } from "@/lib/masterdata/typeHref";
import {
  fetchEntityTypeDetails,
  fetchEntityTypeList,
  fetchPropertyTypeDetails,
  fetchPropertyTypeList,
} from "@/lib/openbis/fetchTypeDefinitions";
import { callOpenbis, type OpenbisSession } from "@/lib/openbis/rpc";
import { connect } from "./connection";

/** Enough types to see each form, without loading hundreds. */
const MAX_TYPES = 25;

let session: OpenbisSession;
beforeAll(async () => {
  session = await connect();
});
afterAll(async () => {
  await callOpenbis(session, "logout");
});

it.each(TYPE_KINDS)("reads the types of a kind: %s", async (kind) => {
  const types = await fetchEntityTypeList(session, kind);
  expect(types.length).toBeGreaterThan(0);
  for (const { code, fieldCount, isInternal } of types.slice(0, MAX_TYPES)) {
    const details = await fetchEntityTypeDetails(session, kind, code);
    expect(details).toMatchObject({ kind, code, isInternal });
    expect(details?.assignments).toHaveLength(fieldCount);
  }
  expect(await fetchEntityTypeDetails(session, kind, "NO_SUCH")).toBeNull();
});

it("reads the property types and where they are used", async () => {
  const properties = await fetchPropertyTypeList(session);
  expect(properties.length).toBeGreaterThan(0);
  for (const { code, dataType, usageCount } of properties.slice(0, MAX_TYPES)) {
    const details = await fetchPropertyTypeDetails(session, code);
    expect(details?.propertyType).toMatchObject({ code, dataType });
    expect(details?.usedIn).toHaveLength(usageCount);
  }
  expect(await fetchPropertyTypeDetails(session, "NO_SUCH")).toBeNull();
});
