import * as RadixSwitch from "@radix-ui/react-switch";
import { useId, useState } from "react";
import "./toggle.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { toggle } from "./toggle.block.web";

export interface ToggleProps extends Omit<
  RadixSwitch.SwitchProps,
  "className"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Marks the field as invalid: adds the `--invalid` modifier and sets `aria-invalid="true"` */
  invalid?: boolean;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof toggle>;
}

/**
 * Bare toggle/switch control — the Radix switch button is this component's
 * own root element, no built-in label/hint/error. Wrap it in `FormField` for
 * that chrome: `<FormField label="..." htmlFor="x"><Toggle id="x" /></FormField>`.
 */
export const Toggle = ({
  className,
  id,
  checked,
  defaultChecked = false,
  onCheckedChange,
  invalid = false,
  styles,
  "aria-invalid": ariaInvalid,
  ...rest
}: ToggleProps) => {
  const generatedId = useId();
  const toggleId = id ?? generatedId;

  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true";

  // The controlled `checked` wins; otherwise the component tracks its own
  // state so `--checked` works uncontrolled too.
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const currentChecked = checked ?? internalChecked;

  const handleCheckedChange = (next: boolean) => {
    if (checked === undefined) {
      setInternalChecked(next);
    }
    onCheckedChange?.(next);
  };

  const [rootProps, childProps] = useBlock(
    toggle,
    {
      checked: currentChecked,
      invalid: isInvalid,
      // an invalid, checked toggle takes the error fill (a block has no compound variant)
      invalidChecked: isInvalid && currentChecked,
    },
    { className, styles },
  );

  return (
    <RadixSwitch.Root
      {...rest}
      id={toggleId}
      checked={currentChecked}
      onCheckedChange={handleCheckedChange}
      {...rootProps}
      aria-invalid={isInvalid ? true : ariaInvalid}
    >
      <RadixSwitch.Thumb {...childProps("thumb")} />
    </RadixSwitch.Root>
  );
};
