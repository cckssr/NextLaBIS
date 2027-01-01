import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { startDatasetUpload } from "@/lib/datasets/startDatasetUpload";
import { parseDatasetCreation } from "@/lib/entities/entityCreation";

/**
 * Checks a new dataset before its files are uploaded. The answer is a
 * `DatasetUploadStart`, also if openBIS would refuse the dataset.
 */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const creation = parseDatasetCreation(await request.json().catch(() => null));
  if (!creation) return new NextResponse(null, { status: 400 });
  return answerWith(() => startDatasetUpload(creation));
}
