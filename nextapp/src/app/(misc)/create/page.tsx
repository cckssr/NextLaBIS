import { redirect } from "next/navigation";

import { newEntityHref } from "@/lib/utils/entityHref";

/** Objects are created most often; their page links to the other kinds. */
export default function CreatePage() {
  redirect(newEntityHref("OBJECT"));
}
