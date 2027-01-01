import { type TextareaHTMLAttributes, useId } from "react";

import "./textarea.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { textarea } from "./textarea.block.web";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Marks the field as invalid: adds the `--invalid` modifier and sets `aria-invalid="true"` */
  invalid?: boolean;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof textarea>;
}

/**
 * Bare textarea — the native `<textarea>` is this component's own root
 * element, no built-in label/hint/error. Wrap it in `FormField` for that
 * chrome: `<FormField label="..." htmlFor="x"><Textarea id="x" /></FormField>`.
 */
export const Textarea = ({
  className,
  id,
  rows = 4,
  invalid = false,
  "aria-invalid": ariaInvalid,
  styles,
  ...rest
}: TextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true";

  const [rootProps] = useBlock(
    textarea,
    { invalid: isInvalid },
    { className, styles },
  );

  return (
    <textarea
      {...rest}
      id={textareaId}
      rows={rows}
      {...rootProps}
      aria-invalid={isInvalid ? true : ariaInvalid}
    />
  );
};
