import { useState } from "react";

import type {
  SettingErrors,
  TypeChangeResult,
} from "@/lib/masterdata/typeSettings";

interface SettingsFormOptions<T> {
  initial: T;
  check: (values: T) => SettingErrors<T>;
  /** Sends the values. */
  onSubmit: (values: T) => Promise<TypeChangeResult>;
  onDone: (code: string) => void;
}

/**
 * State of a form for a type or property type. An error shows once the user
 * has left the field, or has tried to save.
 */
export function useSettingsForm<T extends object>({
  initial,
  check,
  onSubmit,
  onDone,
}: SettingsFormOptions<T>) {
  const [values, setValues] = useState(initial);
  const [left, setLeft] = useState<ReadonlySet<keyof T>>(new Set());
  const [showsAll, setShowsAll] = useState(false);
  const [refused, setRefused] = useState<SettingErrors<T>>({});
  const [failure, setFailure] = useState<{ text: string; code?: string }>();
  const [sending, setSending] = useState(false);
  const errors = check(values);

  function set(next: Partial<T>) {
    setValues((now) => ({ ...now, ...next }));
    setRefused((now) => {
      const rest = { ...now };
      for (const key of Object.keys(next)) delete rest[key as keyof T];
      return rest;
    });
  }

  /** What every input of the form needs. */
  const field = (key: keyof T) => ({
    error:
      refused[key] ?? (showsAll || left.has(key) ? errors[key] : undefined),
    onBlur: () => setLeft((now) => new Set(now).add(key)),
    disabled: sending,
  });

  async function submit() {
    if (sending) return;
    setShowsAll(true);
    setFailure(undefined);
    if (Object.keys(errors).length > 0) return;
    setSending(true);
    try {
      const result = await onSubmit(values);
      if (result.ok) return onDone(result.code);
      setRefused((result.fieldErrors ?? {}) as SettingErrors<T>);
      if (result.formError)
        setFailure({ text: result.formError, code: result.errorCode });
    } catch {
      setFailure({
        text: "The server did not answer. Load the page again to see whether it was saved.",
      });
    }
    setSending(false);
  }

  return { values, set, field, submit, sending, failure };
}
