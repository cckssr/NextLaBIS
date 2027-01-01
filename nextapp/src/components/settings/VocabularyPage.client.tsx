"use client";

import {
  Anchor,
  Badge,
  Group,
  List,
  ScrollArea,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import Link from "next/link";

import { propertyTypeHref } from "@/lib/masterdata/typeHref";
import { toTermUrl, type VocabularyDetails } from "@/lib/masterdata/vocabulary";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { formatUserName } from "@/lib/utils/userFunctions";
import { VocabularyActions } from "./VocabularyActions.client";

export interface VocabularyPageProps {
  vocabulary: VocabularyDetails;
  /** The user is an administrator of the server. @default false */
  canEdit?: boolean;
}

/** A vocabulary: its terms, and the property types that have it. */
export function VocabularyPage({
  vocabulary,
  canEdit = false,
}: VocabularyPageProps) {
  const { code, description, urlTemplate, isInternal, terms, usedIn } =
    vocabulary;
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const hasAdded = terms.some(({ added }) => added);
  return (
    <Stack gap="lg">
      {/* What the vocabulary is for. */}
      <Stack gap={4}>
        <Group gap="sm">
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            {code}
          </Title>
          {isInternal && (
            <Badge variant="default" tt="none">
              Internal
            </Badge>
          )}
          {canEdit && <VocabularyActions vocabulary={vocabulary} />}
        </Group>
        {description && <Text size="sm">{description}</Text>}
      </Stack>
      {/* The terms in the order of a field. */}
      <Stack component="section" gap="xs">
        <Title order={2} size="h4">
          Terms ({terms.length})
        </Title>
        {terms.length === 0 ? (
          <Text size="sm" c="dimmed">
            Without terms, there is nothing to choose in a field.
          </Text>
        ) : (
          <ScrollArea>
            <Table miw={480}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Term</Table.Th>
                  <Table.Th w="40%">Description</Table.Th>
                  {hasAdded && <Table.Th w="25%">Added</Table.Th>}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {terms.map((term) => {
                  const url = toTermUrl(urlTemplate, term.code);
                  const name = term.label || term.code;
                  return (
                    <Table.Tr key={term.code}>
                      <Table.Td style={{ overflowWrap: "anywhere" }}>
                        <Group gap="xs">
                          {url ? (
                            <Anchor
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              size="sm"
                            >
                              {name}
                            </Anchor>
                          ) : (
                            <Text size="sm">{name}</Text>
                          )}
                          {!term.official && (
                            <Badge size="sm" variant="default" tt="none">
                              Unofficial
                            </Badge>
                          )}
                        </Group>
                        {term.label && (
                          <Text size="xs" c="dimmed">
                            {term.code}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td style={{ overflowWrap: "anywhere" }}>
                        {term.description}
                      </Table.Td>
                      {hasAdded && (
                        <Table.Td>
                          {formatUserName(term.added?.by)}
                          <Text size="xs" c="dimmed">
                            {term.added &&
                              formatDay(term.added.at, locale, timeZone)}
                          </Text>
                        </Table.Td>
                      )}
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        )}
      </Stack>
      {/* The fields that offer these terms. */}
      <Stack component="section" gap="xs">
        <Title order={2} size="h4">
          Used in ({usedIn.length})
        </Title>
        {usedIn.length === 0 ? (
          <Text size="sm" c="dimmed">
            No property type has this vocabulary.
          </Text>
        ) : (
          <List size="sm">
            {usedIn.map((type) => (
              <List.Item key={type.code} style={{ overflowWrap: "anywhere" }}>
                <Anchor
                  component={Link}
                  href={propertyTypeHref(type.code)}
                  inherit
                >
                  {type.label}
                </Anchor>{" "}
                <Text span size="xs" c="dimmed">
                  {type.code}
                </Text>
              </List.Item>
            ))}
          </List>
        )}
      </Stack>
    </Stack>
  );
}
