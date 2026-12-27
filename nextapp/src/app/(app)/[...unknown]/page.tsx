import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Not found" };

/** Every address without a page, so that its message has the app shell. */
export default function UnknownPage() {
  notFound();
}
