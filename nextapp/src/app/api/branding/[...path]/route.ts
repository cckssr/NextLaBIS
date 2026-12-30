import { getBrandingFolder } from "@/lib/branding/getBrandingFolder";
import { readBrandFile } from "@/lib/branding/readBrandFiles";

export interface BrandingRouteContext {
  params: Promise<{ path: string[] }>;
}

/** Logo, icon, and fonts of the operator. Public, the login page needs them. */
export async function GET(request: Request, { params }: BrandingRouteContext) {
  const folder = getBrandingFolder();
  const { path } = await params;
  const file = folder && (await readBrandFile(folder, path));
  if (!file) return new Response(null, { status: 404 });

  const isVersioned = new URL(request.url).searchParams.has("v");
  return new Response(file.content, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": isVersioned
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "X-Content-Type-Options": "nosniff",
      // An SVG that is opened directly must not run scripts.
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
