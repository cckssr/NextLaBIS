"use client";

import { Autocomplete, Text, type AutocompleteProps } from "@mantine/core";

import type { PersonRef } from "@/lib/model/OpenBISModel";
import { formatUserName } from "@/lib/utils/userFunctions";

export interface UserInputProps extends Omit<
  AutocompleteProps,
  "data" | "filter" | "limit" | "renderOption"
> {
  /** Whom the field suggests. */
  users: readonly PersonRef[];
}

/**
 * Field for a user ID. It finds users by their name, too, and takes any text:
 * openBIS 7 hides some users from administrators of a space.
 */
export function UserInput({ users, ...input }: UserInputProps) {
  const names = new Map(
    users.map((user) => [user.userId, formatUserName(user)]),
  );
  return (
    <Autocomplete
      autoComplete="off"
      spellCheck={false}
      {...input}
      limit={50}
      data={[...names.keys()]}
      filter={({ options, search }) =>
        options.filter(
          (option) =>
            "value" in option &&
            `${option.value} ${names.get(option.value)}`
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
        )
      }
      renderOption={({ option }) => (
        <div>
          <Text size="sm">{option.value}</Text>
          {names.get(option.value) !== option.value && (
            <Text size="xs" c="dimmed">
              {names.get(option.value)}
            </Text>
          )}
        </div>
      )}
    />
  );
}
