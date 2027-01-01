"use client";

import { Anchor, ScrollArea, Table, Text } from "@mantine/core";
import Link from "next/link";

import {
  describeDataType,
  describeRules,
} from "@/lib/masterdata/describeAssignment";
import { propertyTypeHref } from "@/lib/masterdata/typeHref";
import { groupBySection } from "@/lib/properties/form/formSections";
import type { PropertyAssignment } from "@/lib/properties/model";

export interface TypeFieldTableProps {
  assignments: readonly PropertyAssignment[];
}

/** The properties of a type by section, each with its data type and rules. */
export function TypeFieldTable({ assignments }: TypeFieldTableProps) {
  if (assignments.length === 0)
    return (
      <Text size="sm" c="dimmed">
        This type has no properties.
      </Text>
    );
  return (
    <ScrollArea>
      <Table miw={640}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th w="40%">Property</Table.Th>
            <Table.Th>Data type</Table.Th>
            <Table.Th>Rules</Table.Th>
          </Table.Tr>
        </Table.Thead>
        {groupBySection(assignments).map(({ title, assignments: fields }) => (
          <Table.Tbody key={title ?? ""}>
            {/* Name of the section. */}
            {title !== null && (
              <Table.Tr>
                <Table.Th scope="rowgroup" colSpan={3} pt="md">
                  {title}
                </Table.Th>
              </Table.Tr>
            )}
            {/* Its properties, in the order of the form. */}
            {fields.map((assignment) => {
              const { code, label } = assignment.propertyType;
              return (
                <Table.Tr key={code}>
                  <Table.Td style={{ overflowWrap: "anywhere" }}>
                    <Anchor
                      component={Link}
                      href={propertyTypeHref(code)}
                      size="sm"
                      fw={500}
                    >
                      {label}
                    </Anchor>
                    <Text size="xs" c="dimmed">
                      {code}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {describeDataType(assignment.propertyType)}
                  </Table.Td>
                  <Table.Td>{describeRules(assignment).join(" · ")}</Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        ))}
      </Table>
    </ScrollArea>
  );
}
