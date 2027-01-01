import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchAfsFiles, openAfsFile } from "./afsFiles";
import { fetchDatasetFiles, openDatasetFile } from "./datasetFiles";

const session = {
  baseUrl: "https://openbis.test/",
  token: "admin-240101120000000x00112233445566778899AABBCCDDEEFF",
};

/** Answers every call, and collects the requests. */
function answer(...response: ConstructorParameters<typeof Response>) {
  const mock = vi.fn<typeof fetch>(async () => new Response(...response));
  vi.stubGlobal("fetch", mock);
  return mock;
}

const urlOf = (mock: ReturnType<typeof answer>) =>
  new URL(String(mock.mock.calls[0][0]));

const textOf = (content: ReadableStream | null) => new Response(content).text();

afterEach(() => vi.unstubAllGlobals());

describe("files on objects and collections (AFS)", () => {
  /** The type of an error is always there, but does not say much. */
  const answerError = (message: string) =>
    answer(
      JSON.stringify({
        id: "1",
        result: null,
        error: [
          "ch.ethz.sis.afs.api.dto.ExceptionReason",
          { exceptionCode: 40001, message },
        ],
      }),
      { status: 400 },
    );

  it("lists files and folders", async () => {
    const mock = answer(
      [
        "1-1\t/spectra/pl 595nm.csv\tpl 595nm.csv\tfalse\t8\t1798411152257",
        "1-1\t/spectra\tspectra\ttrue\t\t1798411152257",
        "1-1\t/Übersicht.txt\tÜbersicht.txt\tfalse\t0\t1798411152271",
        "1-1\t/page.html\tpage.html\tfalse\t25\t1798411152499",
      ].join("\n"),
    );
    const files = await fetchAfsFiles(session, "1-1");
    expect(files.map(({ path, size }) => [path, size])).toEqual([
      ["/spectra/pl 595nm.csv", 8],
      ["/spectra", undefined],
      ["/Übersicht.txt", 0],
      ["/page.html", 25],
    ]);
    expect(files[0]).toEqual({
      ownerPermId: "1-1",
      path: "/spectra/pl 595nm.csv",
      name: "pl 595nm.csv",
      directory: false,
      size: 8,
      lastModified: new Date(1798411152257),
    });
    const { pathname, searchParams } = urlOf(mock);
    expect(pathname).toBe("/afs-server/api");
    expect(Object.fromEntries(searchParams)).toEqual({
      method: "list",
      owner: "1-1",
      source: "/",
      recursively: "true",
      sessionToken: session.token,
    });
  });

  it("knows that an owner without files has no folder", async () => {
    answerError(
      "Unknown error of type NoSuchFileException, please contact support, this error comes with message: /data/openbis/store/1/1-1",
    );
    expect(await fetchAfsFiles(session, "1-1")).toEqual([]);
    answer("");
    expect(await fetchAfsFiles(session, "1-1")).toEqual([]);
  });

  it.each([
    [`Session ${session.token} doesn't exist`, "session"],
    [
      `Session ${session.token} don't have rights [Read] over 1-1 / to perform the operation List`,
      "permission",
    ],
    [
      "Unknown error of type UserFailureException, please contact support, this error comes with message: Access denied to object with DataSetPermId = [1-1].",
      "permission",
    ],
    ["Path ../../1/disk/1-1/a&b contains invalid characters", "validation"],
    ["Something else", "server"],
  ])("tells errors apart: %s", async (message, category) => {
    answerError(message);
    const error = await fetchAfsFiles(session, "1-1").catch((e) => e);
    expect(error).toMatchObject({ name: "OpenbisError", category });
    expect(error.message).not.toContain(session.token);
    expect(error.message).not.toContain("disk");
  });

  it("reports a web server that does not know AFS", async () => {
    answer("<html>", { status: 502 });
    await expect(fetchAfsFiles(session, "1-1")).rejects.toMatchObject({
      category: "server",
    });
  });

  it("opens a file", async () => {
    const mock = answer("a;b");
    const file = await openAfsFile(session, "1-1", "/a +&b.csv");
    expect(await textOf(file)).toBe("a;b");
    // AFS does not read `+` as a space.
    expect(String(mock.mock.calls[0][0])).toContain(
      "/afs-server/download?method=plain&owner=1-1&source=%2Fa%20%2B%26b.csv&",
    );
  });

  it("does not open a folder", async () => {
    answer(JSON.stringify({ error: "'/spectra' is not a file." }), {
      status: 400,
    });
    await expect(openAfsFile(session, "1-1", "/spectra")).rejects.toMatchObject(
      { category: "notFound" },
    );
  });
});

describe("files of datasets", () => {
  it.each(["7", "20.10"])("lists files of openBIS %s", async (version) => {
    const url = `../../../recordings/openbis-${version}/dataset-files.json`;
    const mock = answer(readFileSync(new URL(url, import.meta.url), "utf8"));
    const files = await fetchDatasetFiles(session, "1-1");
    expect(files.map(({ path, size }) => [path, size])).toEqual([
      ["/original/default/raw/pl 595nm.csv", 25],
      ["/original/default/raw/Übersicht #1 100%+.txt", 18],
      ["/original/default/leer.txt", 0],
      ["/original/default/readme.txt", 14],
    ]);
    expect(files[3]).toMatchObject({ name: "readme.txt", ownerPermId: "1-1" });
    expect(urlOf(mock).pathname).toBe(
      "/datastore_server/rmi-data-store-server-v3.json",
    );
  });

  it("opens a file", async () => {
    const mock = answer("text", {
      headers: { "Content-Disposition": "inline" },
    });
    const path = "/original/Übersicht #1 100%+.txt";
    const file = await openDatasetFile(session, "1-1", path);
    expect(await textOf(file)).toBe("text");
    const { pathname, searchParams } = urlOf(mock);
    expect(decodeURIComponent(pathname)).toBe(`/datastore_server/1-1${path}`);
    expect(searchParams.get("sessionID")).toBe(session.token);
  });

  // The data store answers with status 200.
  it.each([
    ["Download session expired.", "session"],
    ["<h1>Error</h1>\nResource 'original/a' does not exist.", "notFound"],
    ["<h1>Error</h1>\nData set '1-1' is not accessible.", "notFound"],
    ["<html>Folder</html>", "server"],
  ])("does not take a page for a file: %s", async (page, category) => {
    answer(page);
    await expect(
      openDatasetFile(session, "1-1", "/original/a"),
    ).rejects.toMatchObject({ category });
  });

  it.each([
    ["1-1", "/../../openbis/secret"],
    ["1-1", "/original/./a"],
    ["1-1", "/"],
    ["..", "/openbis/secret"],
  ])("does not leave the dataset: %s %s", async (permId, path) => {
    const mock = answer("");
    await expect(openDatasetFile(session, permId, path)).rejects.toMatchObject({
      category: "notFound",
    });
    expect(mock).not.toHaveBeenCalled();
  });
});
