import {
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "@behivetech/atoms.button";
import { CloseIcon } from "@behivetech/icons.close";
import "./text-field.block.css";
import { assignRef, useBlock, type StylesFor } from "@behivetech/blocks.core";
import { textField } from "./text-field.block.web";

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Marks the field as invalid: adds the `--invalid` modifier and sets `aria-invalid="true"` */
  invalid?: boolean;
  /** An icon drawn inside the field before the text, such as a search glyph; decorative, so it is hidden from assistive technology and the field still needs its own label. With no `icon` and no `allowClear` the field is the bare `<input>` */
  icon?: ReactNode;
  /** Shows a clear button inside the field while it has a value: it empties the field through `onChange`, so controlled and uncontrolled fields both work, and keeps focus in the field. It is not shown on a disabled or read-only field */
  allowClear?: boolean;
  /** Accessible name of the clear button, for translation; defaults to "Clear" */
  clearLabel?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof textField>;
}

const hasText = (value: unknown): boolean => value != null && value !== "";

/**
 * Bare text input — the native `<input>` is this component's own root
 * element, no built-in label/hint/error. Wrap it in `FormField` for that
 * chrome: `<FormField label="..." htmlFor="x"><TextField id="x" /></FormField>`.
 * With `icon` or `allowClear` the input sits in a wrapper that draws the icon
 * and the clear button inside its border.
 */
export const TextField = ({
  className,
  id,
  invalid = false,
  icon,
  allowClear = false,
  clearLabel = "Clear",
  "aria-invalid": ariaInvalid,
  styles,
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  ...rest
}: TextFieldProps) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement | null>(null);
  // A consumer's `ref` arrives as a prop (react-hook-form focuses a control through it): it gets the input too.
  const consumerRef = (rest as { ref?: Ref<HTMLInputElement> }).ref;
  const setInput = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;

      const cleanup = assignRef(consumerRef, node);

      // a cleanup of its own, so the consumer's runs: React calls a ref that returns one with no `null`
      return () => {
        inputRef.current = null;

        if (cleanup) {
          cleanup();
        } else {
          assignRef(consumerRef, null);
        }
      };
    },
    [consumerRef],
  );
  // An uncontrolled field has no value to read in render, so it keeps whether it holds text.
  const [typed, setTyped] = useState(hasText(defaultValue));

  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true";
  const hasIcon = Boolean(icon);
  const filled = value === undefined ? typed : hasText(value);

  const [rootProps, childProps] = useBlock(
    textField,
    { invalid: isInvalid, withIcon: hasIcon, clearable: allowClear },
    { className, styles },
  );

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTyped(hasText(event.target.value));
    onChange?.(event);
  };

  // Writes "" the way typing would, so React calls `onChange` and a controlled owner sees an ordinary change.
  const clear = () => {
    const input = inputRef.current;

    if (input) {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;

      setValue?.call(input, "");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    }
  };

  const input = (
    <input
      {...rest}
      ref={setInput}
      id={fieldId}
      {...rootProps}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      readOnly={readOnly}
      onChange={allowClear ? handleChange : onChange}
      aria-invalid={isInvalid ? true : ariaInvalid}
    />
  );

  return hasIcon || allowClear ? (
    <span {...childProps("field")}>
      {hasIcon && (
        <span {...childProps("icon")} aria-hidden="true">
          {icon}
        </span>
      )}
      {input}
      {allowClear && filled && !disabled && !readOnly && (
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          type="button"
          {...childProps("clear")}
          aria-label={clearLabel}
          onClick={clear}
        >
          <CloseIcon />
        </Button>
      )}
    </span>
  ) : (
    input
  );
};
