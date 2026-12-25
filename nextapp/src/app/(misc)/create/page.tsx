import { redirect } from "next/navigation";

import { newObjectHref } from "@/lib/utils/entityHref";

/** Only objects can be created so far, so their page opens directly. */
export default function CreatePage() {
  redirect(newObjectHref());
}
