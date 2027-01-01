import type { ReactNode } from "react";

/**
 * `view`: the value as text, for reading an entity.
 * `edit`: an input, for creating or editing an entity.
 *
 * An entity switches all of its fields at once (openBIS edits and saves the
 * whole entity), so the mode comes from the form, not from each field.
 */
export type PropertyFieldMode = "view" | "edit";

/**
 * The contract every property field component implements, e.g.
 * `IntegerPropertyField`. It extends the former `FormProps`:
 *
 * | FormProps   | PropertyFieldProps                    |
 * | ----------- | ------------------------------------- |
 * | code        | code                                  |
 * | name        | label (openBIS calls it `label`)      |
 * | description | description                           |
 * | pastValue   | value + onChange (controlled)         |
 * | editable    | mode + readOnly (two separate things) |
 * | mandatory   | mandatory                             |
 * | error       | error                                 |
 *
 * Fields are controlled and typed: `value` is the parsed value (e.g. a
 * `bigint` for INTEGER), `null` when unset. Parsing the raw openBIS string is
 * the job of the data type's `PropertyCodec`, outside the component. The
 * shape matches what `@mantine/form`'s `getInputProps` returns (`value`,
 * `onChange`, `onFocus`, `onBlur`, `error`), so a form can spread it in.
 */
export interface PropertyFieldProps<TValue> {
  /** openBIS property code; the default id and `name` of the input. */
  code: string;
  /** Display name, always shown above the value. */
  label: string;
  /** Only for screen readers, e.g. for an entry of a list with a label. */
  labelHidden?: boolean;
  /** Help text from the property type, shown in a tooltip on the label. */
  description?: string;
  /** Parsed value; `null` when the property is unset. */
  value: TValue | null;
  /** Called with the parsed value, or `null` when the input is cleared. */
  onChange?: (value: TValue | null) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** @default "view" */
  mode?: PropertyFieldMode;
  /** Shows the required marker in edit mode. Validated by the form. */
  mandatory?: boolean;
  /**
   * In edit mode, show the value as text instead of an input, e.g. for
   * properties openBIS manages itself. No effect in view mode.
   */
  readOnly?: boolean;
  /** Completes "Not editable: …" at the lock icon. */
  readOnlyReason?: string;
  /**
   * Error from outside the field (form-level, e.g. "Required", or from the
   * server). The field shows its own field-level error first.
   */
  error?: ReactNode;
  /** Overrides the field's default placeholder (an example value). */
  placeholder?: string;
  /** Input helper below the input in edit mode; an error replaces it. */
  hint?: ReactNode;
  /**
   * The stored raw value as text when it does not parse for the data type
   * (`value` is then `null`). View mode shows it with `error`; edit mode
   * starts with it as input text, so the user can correct it.
   */
  invalidValue?: string;
  /**
   * Called when the field-level error changes: the message while the input
   * cannot be parsed, `null` once it can. While invalid, `onChange` is not
   * called and the form keeps the last valid value, so it needs this to
   * block saving.
   */
  onValidationChange?: (error: string | null) => void;
  /**
   * Called with the input text on every change that cannot be parsed, so a
   * form can keep it in a local draft and put it back as `invalidValue`.
   */
  onInvalidInput?: (text: string) => void;
  /** Overrides the input id; defaults to a unique id derived from `code`. */
  id?: string;
}
