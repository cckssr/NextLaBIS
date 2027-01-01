import { NextResponse, type NextRequest } from "next/server";

import { answerOrStatus, answerWith } from "@/lib/auth/answerWith";
import { isRecord } from "@/lib/entities/requestBody";
import { changeFiles } from "@/lib/files/changeFiles";
import { parseFileChange } from "@/lib/files/fileChanges";
import { parseFileParams } from "@/lib/files/fileParams";
import { getFileContent } from "@/lib/files/getFileContent";
import { readPartData } from "@/lib/files/readPartData";
import {
  discardEntityUpload,
  finishEntityUpload,
  saveEntityPart,
} from "@/lib/files/receiveUpload";
import { toAttachment } from "@/lib/files/toAttachment";
import {
  isFileSize,
  isUploadId,
  isUploadPath,
  parseFilePart,
  parseUploadOwner,
} from "@/lib/files/uploadParams";

/** Downloads one file of an object, collection, or dataset. */
export async function GET(request: NextRequest) {
  const file = parseFileParams(request.nextUrl.searchParams);
  if (!file) return new NextResponse(null, { status: 400 });
  return answerOrStatus(async () => {
    const content = await getFileContent(file, request.signal);
    return new NextResponse(content, {
      headers: {
        // Never opened in the browser: a file can be HTML with a script, which
        // would then run as part of NextLaBIS.
        "Content-Type": "application/octet-stream",
        "Content-Disposition": toAttachment(file.path),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  });
}

/** Receives a part of a new file (`entityPartHref`). */
export async function PUT(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const owner = parseUploadOwner(searchParams.get("owner"));
  const uploadId = searchParams.get("upload");
  const part = parseFilePart(searchParams);
  if (!owner || !part || !isUploadId(uploadId))
    return new NextResponse(null, { status: 400 });
  const data = await readPartData(request);
  if (!data) return new NextResponse(null, { status: 413 });
  if (part.offset + data.length > part.size)
    return new NextResponse(null, { status: 400 });
  return answerOrStatus(async () => {
    await saveEntityPart(owner, uploadId, part, data);
    return new NextResponse(null, { status: 204 });
  });
}

/** Reads the JSON of a request and its owner; `null` if it is none. */
async function readBody(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return null;
  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body)) return null;
  const owner = parseUploadOwner(body.owner);
  return owner && { body, owner };
}

/** The same for a request about an upload. */
async function readUpload(request: NextRequest) {
  const read = await readBody(request);
  if (!read || !isUploadId(read.body.upload)) return null;
  const { owner, body } = read;
  const { path, size } = body;
  return { owner, uploadId: read.body.upload, path, size };
}

/** Moves, renames, or deletes a file or folder, or creates a folder. */
export async function PATCH(request: NextRequest) {
  const read = await readBody(request);
  const change = read && parseFileChange(read.body.change);
  if (!change) return new NextResponse(null, { status: 400 });
  return answerWith(() => changeFiles(read.owner, change));
}

/** Adds a file whose parts have all arrived to its object or collection. */
export async function POST(request: NextRequest) {
  const upload = await readUpload(request);
  if (!upload || !isUploadPath(upload.path) || !isFileSize(upload.size))
    return new NextResponse(null, { status: 400 });
  const { owner, uploadId, path, size } = upload;
  return answerOrStatus(async () => {
    await finishEntityUpload(owner, uploadId, { path, size });
    return new NextResponse(null, { status: 204 });
  });
}

/** Removes the parts of a file whose upload was stopped. */
export async function DELETE(request: NextRequest) {
  const upload = await readUpload(request);
  if (!upload) return new NextResponse(null, { status: 400 });
  return answerOrStatus(async () => {
    await discardEntityUpload(upload.owner, upload.uploadId);
    return new NextResponse(null, { status: 204 });
  });
}
