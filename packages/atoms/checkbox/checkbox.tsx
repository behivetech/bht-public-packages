import * as RadixCheckbox from "@radix-ui/react-checkbox";
import { useId, useState } from "react";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import "./checkbox.block.css";
import { checkbox } from "./checkbox.block.web";

import type { CheckedState } from "@radix-ui/react-checkbox";

export type { CheckedState };

export interface CheckboxProps extends Omit<
  RadixCheckbox.CheckboxProps,
  "className"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Marks the field as invalid: adds the `--invalid` modifier and sets `aria-invalid="true"` */
  invalid?: boolean;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof checkbox>;
}

/**
 * Bare checkbox control — the Radix checkbox button is this component's own
 * root element, no built-in label/hint/error. Wrap it in `FormField` for
 * that chrome: `<FormField label="..." htmlFor="x"><Checkbox id="x" /></FormField>`.
 */
export const Checkbox = ({
  className,
  id,
  checked,
  defaultChecked = false,
  onCheckedChange,
  invalid = false,
  styles,
  "aria-invalid": ariaInvalid,
  ...rest
}: CheckboxProps) => {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;

  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true";

  // The controlled `checked` wins; otherwise the component tracks its own
  // state so `--checked` / `--indeterminate` work uncontrolled too.
  const [internalChecked, setInternalChecked] =
    useState<CheckedState>(defaultChecked);
  const currentChecked = checked ?? internalChecked;

  const handleCheckedChange = (next: CheckedState) => {
    if (checked === undefined) {
      setInternalChecked(next);
    }
    onCheckedChange?.(next);
  };

  const [rootProps, childProps] = useBlock(
    checkbox,
    {
      checked: currentChecked === true,
      indeterminate: currentChecked === "indeterminate",
      invalid: isInvalid,
      // a checked or indeterminate invalid checkbox takes the error fill (a block has no compound variant)
      invalidFilled: isInvalid && currentChecked !== false,
    },
    { className, styles },
  );

  return (
    <RadixCheckbox.Root
      {...rest}
      id={checkboxId}
      checked={currentChecked}
      onCheckedChange={handleCheckedChange}
      {...rootProps}
      aria-invalid={isInvalid ? true : ariaInvalid}
    >
      <RadixCheckbox.Indicator {...childProps("indicator")}>
        {currentChecked === "indeterminate" ? (
          <svg
            {...childProps("icon")}
            viewBox="0 0 12 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M1 2H11" />
          </svg>
        ) : (
          <svg
            {...childProps("icon")}
            viewBox="0 0 12 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M1 5L4.5 8.5L11 1" />
          </svg>
        )}
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
};
