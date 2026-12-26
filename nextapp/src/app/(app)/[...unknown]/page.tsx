import { notFound } from "next/navigation";

/** Every address without a page, so that its message has the app shell. */
export default function UnknownPage() {
  notFound();
}
