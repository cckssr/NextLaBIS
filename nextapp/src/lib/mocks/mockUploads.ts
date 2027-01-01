/** Files to choose for an upload, with sizes but without their content, and an image. */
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

/** Address of `MOCK_IMAGE`, for stories. */
export const mockImageHref = () =>
  `data:image/svg+xml,${encodeURIComponent(MOCK_IMAGE)}`;

/** A spectrum with two peaks, for every preview without a server. */
export const MOCK_IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400"><rect width="640" height="400" fill="#f4f6fb"/><path d="M40 360H600M40 360V40" stroke="#7a869a" stroke-width="2"/><path d="M40 350C160 350 190 90 230 90S300 330 360 330 410 200 440 200 500 350 600 350" fill="none" stroke="#3b5bdb" stroke-width="4"/></svg>`;
