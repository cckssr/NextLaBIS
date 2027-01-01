import { answerWith } from "@/lib/auth/answerWith";
import { getOwnTags } from "@/lib/entities/getOwnTags";

/** All tags of the user. */
export async function GET() {
  return answerWith(getOwnTags);
}
