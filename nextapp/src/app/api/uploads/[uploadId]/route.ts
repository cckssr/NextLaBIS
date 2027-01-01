import { NextResponse, type NextRequest } from "next/server";

import { answerOrStatus } from "@/lib/auth/answerWith";
import { readPartData } from "@/lib/files/readPartData";
import { saveDatasetPart } from "@/lib/files/receiveUpload";
import { isUploadId, parseFilePart } from "@/lib/files/uploadParams";

/** Receives a part of a file for a new dataset (`datasetPartHref`). */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ uploadId: string }> },
) {
  const { uploadId } = await params;
  const part = parseFilePart(request.nextUrl.searchParams);
  if (!part || !isUploadId(uploadId))
    return new NextResponse(null, { status: 400 });
  const data = await readPartData(request);
  if (!data) return new NextResponse(null, { status: 413 });
  if (part.offset + data.length > part.size)
    return new NextResponse(null, { status: 400 });
  return answerOrStatus(async () => {
    await saveDatasetPart(uploadId, part, data);
    return new NextResponse(null, { status: 204 });
  });
}
