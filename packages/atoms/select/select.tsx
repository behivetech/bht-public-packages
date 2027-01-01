import * as RadixSelect from "@radix-ui/react-select";
import {
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import "./select.block.css";
import {
  assignRef,
  useBlock,
  warnUnnamed,
  type StylesFor,
} from "@behivetech/blocks.core";
import { select } from "./select.block.web";
import { SelectContent } from "./select-content.js";
import { SelectItem } from "./select-item.js";

export interface SelectOption {
  /** Text shown for this option */
  label: string;
  /** Value submitted/reported when this option is chosen */
  value: string;
  /** Prevents this option from being selected */
  disabled?: boolean;
  /** A small graphic shown before the label (for example the colors of a theme), in the popup and in the trigger when chosen. Decorative: the label must say everything. Options without one look as before */
  swatch?: ReactNode;
}

export interface SelectProps extends Omit<
  RadixSelect.SelectTriggerProps,
  "className"
> {
  /** Options rendered in the dropdown */
  options: SelectOption[];
  /** Controlled selected value */
  value?: string;
  /** Initial selected value for uncontrolled usage */
  defaultValue?: string;
  /** Called with the new value when the selection changes */
  onValueChange?: (value: string) => void;
  /** Text shown when no value is selected */
  placeholder?: string;
  /** Marks the field as required for form validation */
  required?: boolean;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Form field name submitted with the value */
  name?: string;
  /** Marks the field as invalid: adds the `--invalid` modifier and sets `aria-invalid="true"` */
  invalid?: boolean;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof select>;
}

/**
 * Bare select control — the Radix select trigger button is this component's
 * own root element, no built-in label/hint/error. Wrap it in `FormField` for
 * that chrome: `<FormField label="..." htmlFor="x"><Select id="x" .../></FormField>`.
 * Development warns when no name reaches the control.
 */
export const Select = ({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled,
  required,
  className,
  id,
  name,
  invalid = false,
  "aria-invalid": ariaInvalid,
  styles,
  ...rest
}: SelectProps) => {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true";

  // The controlled `value` wins; otherwise the component tracks its own value
  // so `--placeholder` and the selected item work uncontrolled too.
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = value ?? internalValue;

  const handleValueChange = (next: string) => {
    if (value === undefined) {
      setInternalValue(next);
    }
    onValueChange?.(next);
  };

  const [isOpen, setIsOpen] = useState(false);

  const [rootProps, childProps] = useBlock(
    select,
    {
      disabled: Boolean(disabled),
      invalid: isInvalid,
      open: isOpen,
      // an invalid, open select keeps the error border and ring (a block has no compound variant)
      invalidOpen: isInvalid && isOpen,
      placeholder: currentValue === undefined || currentValue === "",
    },
    // a `combobox` needs a name: a `<label for>` (`FormField`) or the consumer's `aria-label` gives it
    { className, styles, a11y: { named: true } },
  );

  // `named: true` is checked by nothing else: once the control is in the page, development says so when it has
  // no name (a `<label>` names it from outside its props)
  const trigger = useRef<HTMLButtonElement>(null);
  const ariaLabel = rest["aria-label"];
  const ariaLabelledBy = rest["aria-labelledby"];
  // A consumer's `ref` arrives as a prop (react-hook-form focuses the control through it): it gets the trigger too.
  const consumerRef = (rest as { ref?: Ref<HTMLButtonElement> }).ref;
  const setTrigger = useCallback(
    (node: HTMLButtonElement | null) => {
      trigger.current = node;

      const cleanup = assignRef(consumerRef, node);

      // a cleanup of its own, so the consumer's runs: React calls a ref that returns one with no `null`
      return () => {
        trigger.current = null;

        if (cleanup) {
          cleanup();
        } else {
          assignRef(consumerRef, null);
        }
      };
    },
    [consumerRef],
  );

  useEffect(() => {
    const element = trigger.current;

    if (element) {
      warnUnnamed(select.name, [
        element.getAttribute("aria-label"),
        element.getAttribute("aria-labelledby"),
        element.labels.length,
      ]);
    }
  }, [selectId, ariaLabel, ariaLabelledBy]);

  return (
    <RadixSelect.Root
      value={currentValue ?? ""}
      onValueChange={handleValueChange}
      open={isOpen}
      onOpenChange={setIsOpen}
      disabled={disabled}
      required={required}
      name={name}
    >
      <RadixSelect.Trigger
        {...rest}
        ref={setTrigger}
        id={selectId}
        {...rootProps}
        aria-invalid={isInvalid ? true : ariaInvalid}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon asChild>
          <svg
            {...childProps("chevron")}
            viewBox="0 0 12 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M1 1.5L6 6.5L11 1.5" />
          </svg>
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <SelectContent open={isOpen}>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              label={option.label}
              value={option.value}
              disabled={option.disabled}
              swatch={option.swatch}
              selected={option.value === currentValue}
            />
          ))}
        </SelectContent>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
};
