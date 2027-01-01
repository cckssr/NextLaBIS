import { afterEach, describe, expect, it, vi } from "vitest";

import { uploadEntityFiles } from "./uploadFiles";
import { PART_SIZE, parseFilePart } from "./uploadParams";

const owner = { kind: "OBJECT", permId: "1-1" } as const;

interface Sent {
  method: string;
  path?: string;
  offset?: number;
  length?: number;
}

/** Answers with the status `decide` returns, and collects the requests. */
function serve(decide: (sent: Sent) => number | "offline" = () => 204) {
  const requests: Sent[] = [];
  vi.stubGlobal("fetch", async (href: string, request: RequestInit) => {
    request.signal?.throwIfAborted();
    const params = new URL(href, "http://x").searchParams;
    const part = parseFilePart(params);
    const sent: Sent =
      request.method === "PUT"
        ? {
            method: "PUT",
            path: part?.path,
            offset: part?.offset,
            length: (request.body as Blob).size,
          }
        : {
            method: request.method!,
            path: JSON.parse(String(request.body)).path,
          };
    requests.push(sent);
    const status = decide(sent);
    if (status === "offline") throw new TypeError("fetch failed");
    return new Response(null, { status });
  });
  return requests;
}

const item = (path: string, size: number) => ({
  path,
  file: new File([new Uint8Array(size)], path),
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("uploadEntityFiles", () => {
  it("sends the parts of a file in order, then finishes it", async () => {
    const requests = serve();
    const progress = vi.fn();
    const done = vi.fn();
    const result = await uploadEntityFiles(
      owner,
      [item("large", PART_SIZE + 5)],
      { onProgress: progress, onFileDone: done },
    );
    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      { method: "PUT", path: "large", offset: 0, length: PART_SIZE },
      { method: "PUT", path: "large", offset: PART_SIZE, length: 5 },
      { method: "POST", path: "large" },
    ]);
    const total = PART_SIZE + 5;
    expect(progress).toHaveBeenLastCalledWith({ sent: total, total, files: 1 });
    expect(done).toHaveBeenCalledExactlyOnceWith("large");
  });

  it("sends an empty file, too", async () => {
    const requests = serve();
    await uploadEntityFiles(owner, [item("empty", 0)], {});
    expect(requests).toMatchObject([
      { method: "PUT", offset: 0, length: 0 },
      { method: "POST" },
    ]);
  });

  it("repeats a part after the connection or a server failed", async () => {
    vi.useFakeTimers();
    const answers = ["offline", 502, 204, 204] as const;
    let index = 0;
    const requests = serve(() => answers[index++]);
    const upload = uploadEntityFiles(owner, [item("a", 3)], {});
    await vi.runAllTimersAsync();
    expect(await upload).toEqual({ ok: true });
    expect(requests.map(({ method }) => method)).toEqual([
      "PUT",
      "PUT",
      "PUT",
      "POST",
    ]);
  });

  it("gives up in the end", async () => {
    vi.useFakeTimers();
    serve(() => "offline");
    const upload = uploadEntityFiles(owner, [item("a", 3)], {});
    await vi.runAllTimersAsync();
    expect(await upload).toMatchObject({
      error: expect.stringContaining("a could not be uploaded"),
    });
  });

  it("stops at a refusal, and removes what has arrived", async () => {
    const requests = serve(({ method }) => (method === "POST" ? 409 : 204));
    const items = Array.from({ length: 9 }, (_, i) => item(`f${i}`, 1));
    const result = await uploadEntityFiles(owner, items, {});
    expect(result).toMatchObject({
      error: expect.stringContaining("with the name f0 already"),
    });
    const methods = requests.map(({ method }) => method);
    expect(methods.filter((m) => m === "PUT")).toHaveLength(3);
    expect(methods.filter((m) => m === "DELETE")).toHaveLength(3);
  });

  it("can be cancelled", async () => {
    const abort = new AbortController();
    const requests = serve(() => {
      abort.abort();
      return 204;
    });
    const result = await uploadEntityFiles(owner, [item("a", PART_SIZE * 2)], {
      signal: abort.signal,
    });
    expect(result).toMatchObject({ error: "The upload was cancelled." });
    expect(requests.filter(({ method }) => method === "PUT")).toHaveLength(1);
  });
});
