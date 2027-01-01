/** Files to choose for an upload, with sizes but without their content. */
import { toUploadItems, type UploadItem } from "@/lib/files/uploadItems";

/** A file that only says it is so large. */
export function mockFile(path: string, size = 1_200): File {
  const file = new File(["mock"], path.split("/").at(-1) ?? path);
  return Object.defineProperties(file, {
    size: { value: size },
    relativePath: { value: path, configurable: true },
  });
}

/** What the component has after the user chose files with these paths. */
export const mockUploadItems = (...paths: string[]): UploadItem[] =>
  toUploadItems(
    paths.map((path, index) => mockFile(path, 48_200 * (index + 1))),
  );
