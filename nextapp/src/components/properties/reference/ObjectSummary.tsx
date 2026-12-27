import { Anchor, Stack, Text } from "@mantine/core";
import Link from "next/link";

import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import { entityHref } from "@/lib/utils/entityHref";

export interface ObjectSummaryProps {
  object: ObjectReferenceOption;
  /** The code links to the page of the object. */
  link?: boolean;
  /** Says the type, where objects of several types are listed. */
  withType?: boolean;
}

/** An object in a list or picker: code and name, with its identifier below. */
export function ObjectSummary({
  object,
  link = false,
  withType = false,
}: ObjectSummaryProps) {
  return (
    <Stack gap={0} miw={0}>
      <Text component="div" size="sm" style={{ overflowWrap: "anywhere" }}>
        {/* Code, linked in view mode, and name. */}
        {link ? (
          <Anchor
            component={Link}
            href={entityHref("OBJECT", object.permId)}
            size="sm"
            fw={500}
          >
            {object.code}
          </Anchor>
        ) : (
          <Text component="span" size="sm" fw={500}>
            {object.code}
          </Text>
        )}
        {object.name && (
          <Text component="span" size="sm" c="dimmed">
            {" · "}
            {object.name}
          </Text>
        )}
      </Text>
      {/* Type, and the identifier, i.e. where the object is. */}
      <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
        {withType && `${object.objectTypeCode} · `}
        {object.identifier}
      </Text>
    </Stack>
  );
}
