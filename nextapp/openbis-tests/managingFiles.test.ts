import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { fetchAfsFiles, openAfsPreview } from "@/lib/openbis/afsFiles";
import {
  createAfsFolder,
  moveAfsEntry,
  trashAfsEntry,
} from "@/lib/openbis/changeAfsFiles";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { callOpenbis, type OpenbisSession } from "@/lib/openbis/rpc";
import { finishAfsUpload, writeAfsPart } from "@/lib/openbis/uploadAfsFile";
import { categoryOf, connect } from "./connection";
import {
  createSimple,
  createTestSpace,
  mayWrite,
  type TestSpace,
} from "./testSpace";

// These tests write, only in a space of their own that they delete again.
if (!mayWrite)
  console.log("Managing files is not tested: OPENBIS_TEST_WRITE is not 1");

/** A black BMP image of 20 × 20 pixels. */
function createImage(): Buffer<ArrayBuffer> {
  const image = Buffer.alloc(54 + 20 * 20 * 3);
  image.write("BM");
  image.writeUInt32LE(image.length, 2);
  image.writeUInt32LE(54, 10);
  for (const [value, offset] of [
    [40, 14],
    [20, 18],
    [20, 22],
  ])
    image.writeUInt32LE(value, offset);
  image.writeUInt16LE(1, 26);
  image.writeUInt16LE(24, 28);
  return image;
}

let session: OpenbisSession;
let space: TestSpace;
let owner = "";
let hasAfs = false;

beforeAll(async () => {
  if (!mayWrite) return;
  session = await connect();
  hasAfs = (await getServerCapabilities(session)).afs;
  space = await createTestSpace(session, "MANAGING");
});
afterAll(async () => {
  if (!session) return;
  await space?.remove();
  await callOpenbis(session, "logout");
});

/** A new object with these files. */
async function createOwner(...paths: string[]) {
  const code = `OBJECT_${randomUUID().slice(0, 8)}`.toUpperCase();
  owner = await createSimple(session, space.code, { kind: "OBJECT", code });
  for (const path of paths) await upload(path);
}

async function upload(path: string, content = Buffer.from(path)) {
  const id = randomUUID();
  await writeAfsPart(session, owner, id, 0, content);
  await finishAfsUpload(session, owner, id, { path, size: content.length });
}

const list = async () =>
  (await fetchAfsFiles(session, owner)).map(({ path }) => path).sort();

describe.skipIf(!mayWrite)("files of an object", () => {
  it("are renamed and moved with their folder", async ({ skip }) => {
    skip(!hasAfs, "openBIS 20.10 has none");
    await createOwner("a/x.txt", "b.txt");
    await moveAfsEntry(session, owner, "/a", "/new/Größe (1)");
    await moveAfsEntry(session, owner, "/b.txt", "/c.txt");
    expect(await list()).toEqual([
      "/c.txt",
      "/new",
      "/new/Größe (1)",
      "/new/Größe (1)/x.txt",
    ]);
  });

  it("are not overwritten, nor moved below a file", async ({ skip }) => {
    skip(!hasAfs, "openBIS 20.10 has none");
    await createOwner("a.txt", "b.txt", "d/x");
    const before = await list();
    const move = (to: string) =>
      categoryOf(moveAfsEntry(session, owner, "/a.txt", to));
    expect(await move("/b.txt")).toBe("conflict");
    expect(await move("/d")).toBe("conflict");
    expect(await move("/b.txt/a.txt")).toBe("conflict");
    expect(await move("/a*b")).toBe("validation");
    expect(await categoryOf(moveAfsEntry(session, owner, "/gone", "/x"))).toBe(
      "notFound",
    );
    expect(
      await categoryOf(createAfsFolder(session, owner, "/b.txt/new")),
    ).toBe("conflict");
    expect(await categoryOf(createAfsFolder(session, owner, "/d"))).toBe(
      "conflict",
    );
    expect(await list()).toEqual(before);
  });

  it("come back from the trash, each folder with its own files", async ({
    skip,
  }) => {
    skip(!hasAfs, "openBIS 20.10 has none");
    await createOwner("d/a.txt", "d/b.txt");
    const first = await trashAfsEntry(session, owner, "/d/a.txt");
    const folder = await trashAfsEntry(session, owner, "/d");
    expect(await list()).toEqual([]);
    await moveAfsEntry(session, owner, folder, "/d");
    expect(await list()).toEqual(["/d", "/d/b.txt"]);
    await moveAfsEntry(session, owner, first, "/d/a.txt");
    expect(await list()).toEqual(["/d", "/d/a.txt", "/d/b.txt"]);
  });

  it("go to the trash if a file with the name of their folder is there", async ({
    skip,
  }) => {
    skip(!hasAfs, "openBIS 20.10 has none");
    await createOwner("d");
    await trashAfsEntry(session, owner, "/d");
    await upload("d/a.txt");
    const path = await trashAfsEntry(session, owner, "/d/a.txt");
    expect(await list()).toEqual(["/d"]);
    await moveAfsEntry(session, owner, path, "/d/a.txt");
    expect(await list()).toEqual(["/d", "/d/a.txt"]);
  });

  it("have an empty folder, also as the first one", async ({ skip }) => {
    skip(!hasAfs, "openBIS 20.10 has none");
    await createOwner();
    await createAfsFolder(session, owner, "/empty");
    const [folder] = await fetchAfsFiles(session, owner);
    expect(folder).toMatchObject({ path: "/empty", directory: true });
  });

  it("have a JPEG as preview if they are an image", async ({ skip }) => {
    skip(!hasAfs, "openBIS 20.10 has none");
    await createOwner("text.bmp");
    await upload("black.bmp", createImage());
    const image = new Uint8Array(
      await new Response(
        await openAfsPreview(session, owner, "/black.bmp"),
      ).arrayBuffer(),
    );
    expect([...image.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(await categoryOf(openAfsPreview(session, owner, "/text.bmp"))).toBe(
      "notFound",
    );
  });
});
