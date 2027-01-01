import { answerWith } from "@/lib/auth/answerWith";
import { getTypeChoices } from "@/lib/masterdata/getTypeChoices";

/** What the forms for types let the user choose from. */
export const GET = () => answerWith(getTypeChoices);
