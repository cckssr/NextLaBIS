import { EntityNotFound } from "@/components/entities/page/EntityNotFound.client";

/** Rendered when a page calls `notFound()`, and for unknown addresses. */
export default function NotFoundPage() {
  return <EntityNotFound />;
}
