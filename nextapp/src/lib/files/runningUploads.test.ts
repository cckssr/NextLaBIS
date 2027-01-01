import { expect, it, vi } from "vitest";

import { runForUpload, stopUpload } from "./runningUploads";

it("waits for the part that is on its way, and takes no more", async () => {
  let arrive = () => {};
  const part = runForUpload(
    "a",
    () => new Promise<void>((resolve) => (arrive = resolve)),
  );
  const stopped = vi.fn();
  const stop = stopUpload("a").then(stopped);
  await Promise.resolve();
  expect(stopped).not.toHaveBeenCalled();

  const late = vi.fn(async () => {});
  await expect(runForUpload("a", late)).rejects.toMatchObject({
    category: "notFound",
  });
  expect(late).not.toHaveBeenCalled();

  arrive();
  await Promise.all([part, stop]);
  expect(stopped).toHaveBeenCalledOnce();
});

it("stops also after a part has failed, and leaves other uploads alone", async () => {
  const part = runForUpload("b", () => Promise.reject(new Error("no")));
  await expect(part).rejects.toThrow("no");
  await stopUpload("b");
  expect(await runForUpload("c", async () => 1)).toBe(1);
});
