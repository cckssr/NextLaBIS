import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { DatasetCreation } from "@/lib/datasets/model";
import { PART_SIZE } from "@/lib/files/uploadParams";
import {
  callAfs,
  fetchAfsFiles,
  fetchAfsFolder,
  openAfsFile,
} from "@/lib/openbis/afsFiles";
import {
  checkDataset,
  createDataset,
  uploadDatasetPart,
} from "@/lib/openbis/createDataset";
import { fetchDatasetFiles, openDatasetFile } from "@/lib/openbis/datasetFiles";
import { fetchCanCreate } from "@/lib/openbis/fetchCanCreate";
import { fetchDatasetOverview } from "@/lib/openbis/fetchDatasetOverview";
import { fetchNewDataset } from "@/lib/openbis/fetchNewEntity";
import { fetchObjectOverview } from "@/lib/openbis/fetchObjectOverview";
import { fetchTypeChoice } from "@/lib/openbis/fetchTypeChoice";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { callOpenbis, type OpenbisSession } from "@/lib/openbis/rpc";
import {
  discardAfsUpload,
  finishAfsUpload,
  writeAfsPart,
} from "@/lib/openbis/uploadAfsFile";
import { entityHref } from "@/lib/utils/entityHref";
import { categoryOf, connect } from "./connection";
import {
  createSimple,
  createTestSpace,
  mayWrite,
  type TestSpace,
} from "./testSpace";

// These tests write, only in a space of their own that they delete again.
if (!mayWrite)
  console.log("Uploading is not tested: OPENBIS_TEST_WRITE is not 1");

/** The mock type with a number among its properties, see `seed-openbis`. */
const TYPE = "NLB_RAW_DATA";
const NUMBER = "NLB_RAW_DATA.INTEGRATION_TIME";

let session: OpenbisSession;
let space: TestSpace;
let objectId = "";
let collectionId = "";
let hasAfs = false;

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  hasAfs = (await getServerCapabilities(session)).afs;
  space = await createTestSpace(session, "UPLOADING");
  const create = (kind: "COLLECTION" | "OBJECT", collection?: string) =>
    createSimple(session, space.code, { kind, code: kind, collection });
  collectionId = await create("COLLECTION");
  objectId = await create("OBJECT", `/${space.code}/PROJECT/COLLECTION`);
});

afterAll(async () => {
  if (!session) return;
  await space?.remove();
  await callOpenbis(session, "logout");
});

const onObject = (creation: Partial<DatasetCreation> = {}) => ({
  typeCode: TYPE,
  placeId: entityHref("OBJECT", objectId),
  properties: {},
  ...creation,
});

/** A little more than one part. */
const LARGE = randomBytes(PART_SIZE + 1000);

const partsOf = (data: Buffer) =>
  [0, PART_SIZE]
    .filter((offset) => offset === 0 || offset < data.length)
    .map((offset) => ({
      offset,
      data: new Uint8Array(data.subarray(offset, offset + PART_SIZE)),
    }));

async function contentOf(stream: ReadableStream | null) {
  return Buffer.from(await new Response(stream).arrayBuffer());
}

describe.runIf(mayWrite)("datasets of uploaded files", () => {
  async function upload(files: Record<string, Buffer>) {
    const uploadId = randomUUID();
    for (const [path, content] of Object.entries(files))
      for (const { offset, data } of partsOf(content)) {
        const part = { path, offset, size: content.length };
        await uploadDatasetPart(session, uploadId, part, data);
        // As after a lost answer.
        await uploadDatasetPart(session, uploadId, part, data);
      }
    return uploadId;
  }

  async function create(creation: DatasetCreation, uploadId: string) {
    expect(await checkDataset(session, creation)).toBeNull();
    const result = await createDataset(session, { ...creation, uploadId });
    if (!result.ok) throw new Error(JSON.stringify(result));
    return result.permId;
  }

  it("creates one of a folder with files of all sizes on an object", async () => {
    const files = {
      "DEFAULT/large.bin": LARGE,
      "DEFAULT/empty.txt": Buffer.alloc(0),
      "DEFAULT/sub/Grüße & 50%+#1.csv": Buffer.from("a,b\n"),
    };
    const permId = await create(
      onObject({ properties: { [NUMBER]: 1.5 } }),
      await upload(files),
    );
    const { dataset } = (await fetchDatasetOverview(session, permId))!;
    expect(dataset).toMatchObject({
      type: { code: TYPE },
      object: { permId: objectId },
      collection: { permId: collectionId },
      datasetKind: "PHYSICAL",
    });
    expect(Number(dataset.properties[NUMBER])).toBe(1.5);
    const stored = await fetchDatasetFiles(session, permId);
    expect(stored.map(({ path, size }) => [path, size]).sort()).toEqual(
      Object.entries(files)
        .map(([path, content]) => [`/original/${path}`, content.length])
        .sort(),
    );
    const large = await openDatasetFile(
      session,
      permId,
      "/original/DEFAULT/large.bin",
    );
    expect((await contentOf(large)).equals(LARGE)).toBe(true);
  });

  it("creates one of a single file in a collection", async () => {
    const placeId = entityHref("COLLECTION", collectionId);
    const permId = await create(
      onObject({ placeId }),
      await upload({ "a.txt": Buffer.from("a") }),
    );
    const files = await fetchDatasetFiles(session, permId);
    expect(files.map(({ path }) => path)).toEqual(["/original/a.txt"]);
    const { place, types } = await fetchTypeChoice(session, "DATASET", placeId);
    expect(place?.permId).toBe(collectionId);
    expect(types.find(({ code }) => code === TYPE)?.usedInPlace).toBe(2);
  });

  it("finds out before the upload what openBIS would refuse", async () => {
    const count = async () =>
      (await fetchObjectOverview(session, objectId))!.datasets.length;
    const before = await count();
    const check = (creation: Partial<DatasetCreation>) =>
      checkDataset(session, onObject(creation));
    expect(await check({ properties: { [NUMBER]: "many" } })).toMatchObject({
      propertyErrors: { [NUMBER]: expect.any(String) },
    });
    expect(await check({ typeCode: "NOPE" })).toMatchObject({
      formError: expect.stringContaining("NOPE"),
    });
    expect(await check({ placeId: entityHref("OBJECT", "1-1") })).toMatchObject(
      { formError: expect.any(String) },
    );
    expect(await check({})).toBeNull();
    expect(await count()).toBe(before);
  });

  it("says that the files are gone", async () => {
    expect(
      await createDataset(session, { ...onObject(), uploadId: randomUUID() }),
    ).toMatchObject({ ok: false, formError: expect.stringContaining("gone") });
  });

  it("knows where the user can create one", async () => {
    const place = `/${space.code}/PROJECT`;
    expect(await fetchCanCreate(session, "DATASET", place)).toBe(true);
    const { typeCode, placeId } = onObject();
    const form = await fetchNewDataset(session, { typeCode, placeId });
    expect(form?.place).toMatchObject({ kind: "OBJECT", permId: objectId });
    expect(
      await fetchNewDataset(session, {
        typeCode,
        placeId: entityHref("PROJECT", space.projectId),
      }),
    ).toBeNull();
  });
});

describe.runIf(mayWrite)("files on objects and collections", () => {
  async function upload(path: string, content: Buffer, owner = objectId) {
    const id = randomUUID();
    for (const { offset, data } of partsOf(content))
      await writeAfsPart(session, owner, id, offset, data);
    await finishAfsUpload(session, owner, id, { path, size: content.length });
    return id;
  }

  const pathsOf = async (owner = objectId) =>
    (await fetchAfsFiles(session, owner))
      .filter(({ directory }) => !directory)
      .map(({ path }) => path)
      .sort();

  it("adds files, also large and empty ones", async (test) => {
    test.skip(!hasAfs, "openBIS 20.10 has none");
    const id = await upload("sub/Größe 1.bin", LARGE);
    await upload("empty.txt", Buffer.alloc(0));
    await upload("a.txt", Buffer.from("a"), collectionId);
    expect(await pathsOf()).toEqual(["/empty.txt", "/sub/Größe 1.bin"]);
    expect(await pathsOf(collectionId)).toEqual(["/a.txt"]);
    const content = await openAfsFile(session, objectId, "/sub/Größe 1.bin");
    expect((await contentOf(content)).equals(LARGE)).toBe(true);
    // As after a lost answer.
    await finishAfsUpload(session, objectId, id, {
      path: "sub/Größe 1.bin",
      size: LARGE.length,
    });
  });

  it("overwrites nothing", async (test) => {
    test.skip(!hasAfs, "openBIS 20.10 has none");
    await upload("taken.txt", Buffer.from("first"));
    const data = Buffer.from("other");
    for (const path of ["taken.txt", "taken.txt/below.txt"])
      expect(await categoryOf(upload(path, data))).toBe("conflict");
    const content = await openAfsFile(session, objectId, "/taken.txt");
    expect(String(await contentOf(content))).toBe("first");
  });

  it("shows neither files that are not complete nor the trash", async (test) => {
    test.skip(!hasAfs, "openBIS 20.10 has none");
    const before = await pathsOf();
    const id = randomUUID();
    await writeAfsPart(session, objectId, id, 0, Buffer.from("abc"));
    expect(await pathsOf()).toEqual(before);
    expect(
      await categoryOf(
        finishAfsUpload(session, objectId, id, { path: "b.txt", size: 9 }),
      ),
    ).toBe("server");
    await discardAfsUpload(session, objectId, id);
    await discardAfsUpload(session, objectId, id);
    const all = await fetchAfsFolder(session, objectId, "/");
    expect(all.filter(({ name }) => name.endsWith(".part")).length).toBe(
      // Of the two files the test before could not finish.
      2,
    );
    await upload("trash.txt", Buffer.from("x"));
    await callAfs(session, "api", {}, undefined, {
      method: "DELETE",
      body: {
        method: "delete",
        owner: objectId,
        source: "/trash.txt",
        trash: "true",
      },
    });
    expect(await pathsOf()).toEqual(before);
  });
});
