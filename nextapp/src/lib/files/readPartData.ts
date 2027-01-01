import { PART_SIZE } from "./uploadParams";

/**
 * Reads the body of a request with a part of a file.
 *
 * @returns `null` if it is larger than a part can be
 */
export async function readPartData(
  request: Request,
): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get("content-length")) > PART_SIZE) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  // The header can be missing or wrong.
  const reader = request.body?.getReader();
  for (;;) {
    const result = await reader?.read();
    if (!result || result.done) return Buffer.concat(chunks);
    length += result.value.length;
    if (length > PART_SIZE) {
      await reader?.cancel();
      return null;
    }
    chunks.push(result.value);
  }
}
