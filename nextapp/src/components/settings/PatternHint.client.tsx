"use client";

import { Stack, Text } from "@mantine/core";

import { getPatternHelp } from "@/lib/masterdata/patternHelp";
import type {
  PropertyDataType,
  PropertyPatternType,
} from "@/lib/properties/model";
import { SettingHint } from "./SettingHint.client";

export interface PatternHintProps {
  /** Name of the input. */
  label: string;
  patternType: Exclude<PropertyPatternType, "NONE">;
  dataType: PropertyDataType;
}

/** How to write a limit for values of a data type, with examples. */
export function PatternHint({
  label,
  patternType,
  dataType,
}: PatternHintProps) {
  const { rule, examples, note } = getPatternHelp(patternType, dataType);
  return (
    <SettingHint label={label}>
      <Stack gap={6}>
        <Text size="sm">{rule}</Text>
        {/* Examples to copy, each with what it lets through. */}
        {examples.map(({ pattern, tip }) => (
          <Text key={pattern} size="sm">
            <Text span inherit ff="monospace" fw={600}>
              {pattern}
            </Text>
            <br />
            {tip}
          </Text>
        ))}
        {note && <Text size="sm">{note}</Text>}
      </Stack>
    </SettingHint>
  );
}
