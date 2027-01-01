import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchAfsFiles } from "./afsFiles";
import {
  checkDataset,
  createDataset,
  uploadDatasetPart,
} from "./createDataset";
import { finishAfsUpload, writeAfsPart } from "./uploadAfsFile";

const session = {
  baseUrl: "https://openbis.test",
  token: "admin-240101120000000x00112233445566778899AABBCCDDEEFF",
};
const ID = "0d5e1a52-7c3f-4b8e-9a51-2f6f0c1b7d10";

type Answer = (url: URL, body: unknown) => string | Response;

/** Stands for a server, and collects the requests. */
function serve(answer: Answer) {
  const mock = vi.fn<typeof fetch>(async (input, init) => {
    const result = answer(new URL(String(input)), init?.body);
    return typeof result === "string" ? new Response(result) : result;
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => vi.unstubAllGlobals());

describe("files on objects (AFS)", () => {
  it("sends a part in the form AFS reads", async () => {
    const mock = serve(() => "true");
    await writeAfsPart(session, "1-1", ID, 2 ** 33, Buffer.from("ab"));
    const [url, request] = mock.mock.calls[0];
    expect(new URL(String(url)).searchParams.get("method")).toBe("write");
    const source = `/.${ID}.part`;
    expect(Buffer.from(request!.body as Uint8Array)).toEqual(
      Buffer.concat([
        Buffer.from([0, 0, 0, 1, 0, 0, 0, 3]),
        Buffer.from("1-1"),
        Buffer.from([0, 0, 0, source.length]),
        Buffer.from(source),
        Buffer.from([0, 0, 0, 2, 0, 0, 0, 0]),
        Buffer.from([0, 0, 0, 2, 0, 0, 0, 2]),
        Buffer.from("ab"),
      ]),
    );
  });

  it("hides the trash, snapshots, and files that are not complete", async () => {
    serve(() =>
      [
        "/a.txt",
        "/.afs.trash/b.txt",
        "/.afs.snapshots/a.txt/1",
        `/.${ID}.part`,
        "/.hidden",
      ]
        .map((path) => `1-1\t${path}\t${path}\tfalse\t1\t0`)
        .join("\n"),
    );
    const files = await fetchAfsFiles(session, "1-1");
    expect(files.map(({ path }) => path)).toEqual(["/a.txt", "/.hidden"]);
  });

  /** A file with 3 bytes has arrived; the folder `b` is a file. */
  const listing: Answer = (url) => {
    const source = url.searchParams.get("source");
    if (source === null) return "true"; // Moves nothing, as AFS below a file.
    return source === "/"
      ? `1-1\t/.${ID}.part\t.\tfalse\t3\t0`
      : "1-1\t/b\tb\tfalse\t1\t0";
  };

  it.each([
    [3, "conflict"],
    [4, "server"],
  ])("does not believe AFS: size %i", async (size, category) => {
    serve(listing);
    await expect(
      finishAfsUpload(session, "1-1", ID, { path: "b/c.txt", size }),
    ).rejects.toMatchObject({ category });
  });
});

describe("files of datasets", () => {
  const part = { path: "a b.txt", offset: 8, size: 20 };
  const data = new Uint8Array(4);

  it("sends a part to the workspace of the session", async () => {
    const mock = serve(() => '{"id":1,"status":"ok"}');
    await uploadDatasetPart(session, ID, part, data);
    const { pathname, searchParams } = new URL(String(mock.mock.calls[0][0]));
    expect(pathname).toBe("/datastore_server/session_workspace_file_upload");
    expect(Object.fromEntries(searchParams)).toMatchObject({
      filename: `${ID}/a b.txt`,
      startByte: "8",
      endByte: "12",
      size: "20",
    });
  });

  it("knows when the session has ended", async () => {
    serve(() => new Response("x.InvalidSessionException: …", { status: 500 }));
    await expect(
      uploadDatasetPart(session, ID, part, data),
    ).rejects.toMatchObject({ category: "session" });
  });

  it("keeps the token out of errors", async () => {
    serve(() => new Response(`No: ${session.token}`, { status: 500 }));
    const error = await uploadDatasetPart(session, ID, part, data).catch(
      (e: Error) => e,
    );
    expect(error).toMatchObject({ category: "server" });
    expect(String(error)).not.toContain(session.token);
  });
});

describe("datasets", () => {
  const creation = {
    typeCode: "RAW",
    placeId: "/object/1-1",
    properties: {},
  };

  /** Stands for openBIS, which answers the creation with an error. */
  const openbis = (message: string, mandatory = false) =>
    serve((_, body) => {
      const { method } = JSON.parse(String(body));
      if (method === "getDataSetTypes")
        return JSON.stringify({
          result: {
            RAW: {
              "@id": 1,
              code: "RAW",
              description: null,
              propertyAssignments: mandatory
                ? [
                    {
                      "@id": 2,
                      mandatory: true,
                      plugin: null,
                      propertyType: {
                        "@id": 3,
                        code: "NAME",
                        label: "Name",
                        dataType: "VARCHAR",
                        vocabulary: null,
                        sampleType: null,
                      },
                    },
                  ]
                : [],
            },
          },
        });
      if (method === "searchDataStores")
        return JSON.stringify({
          result: {
            objects: [
              { "@id": 1, code: "AFS" },
              { "@id": 2, code: "DSS1" },
            ],
          },
        });
      return JSON.stringify({ error: { message } });
    });

  const DONE =
    "Object with SamplePermId = [NEXTLABIS-DRY-RUN] has not been found.";

  it("are fine if only the made-up object is missing", async () => {
    const mock = openbis(DONE);
    expect(await checkDataset(session, creation)).toBeNull();
    const sent = String(mock.mock.calls.at(-1)![1]!.body);
    expect(sent).toContain('"permId":"DSS1"');
  });

  it("need their mandatory values, which the attempt does not show", async () => {
    openbis(DONE, true);
    expect(await checkDataset(session, creation)).toEqual({
      ok: false,
      propertyErrors: { NAME: "Required" },
    });
  });

  it("are refused with the reason of openBIS", async () => {
    openbis("Access denied to object with SamplePermId = [1-1].");
    expect(await checkDataset(session, creation)).toMatchObject({
      formError: expect.stringContaining("right"),
    });
  });

  it("say so if the data store gives no reason", async () => {
    openbis("Could not process file a.txt");
    expect(
      await createDataset(session, { ...creation, uploadId: ID }),
    ).toMatchObject({ formError: expect.stringContaining("log") });
  });
});
