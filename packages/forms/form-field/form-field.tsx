import { type HTMLAttributes, type ReactNode } from "react";

import "./form-field.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { formField } from "./form-field.block.web";

export interface FormFieldProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Field label */
  label?: ReactNode;
  /** Associates the label with the control — pass the same id you give the control */
  htmlFor?: string;
  /** Supporting hint text; hidden while `error` is present. With `htmlFor` set it has the id `<htmlFor>-hint`: give the control `aria-describedby` of that id so a screen reader reads it with the control */
  hint?: ReactNode;
  /** Error message; also visually marks the field as invalid. With `htmlFor` set it has the id `<htmlFor>-error` */
  error?: ReactNode;
  /** Shows a required marker next to the label */
  required?: boolean;
  /** The form control this field wraps */
  children: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof formField>;
}

/**
 * Dumb wrapper providing label + hint/error + required-marker layout around
 * any form control (Checkbox, Input, Textarea, Select, Toggle, ...) — the
 * same job AntD's `Form.Item` does. The control itself owns none of this
 * chrome; it just needs an `id` matching `htmlFor`.
 */
export const FormField = ({
  className,
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  styles,
  ...rest
}: FormFieldProps) => {
  const [rootProps, childProps] = useBlock(
    formField,
    { error: !!error },
    { className, styles },
  );

  return (
    <div {...rest} {...rootProps}>
      {label !== undefined && (
        <label {...childProps("label")} htmlFor={htmlFor}>
          {label}
          {required && (
            <span {...childProps("required")} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {hint !== undefined && error === undefined && (
        <span
          id={htmlFor ? `${htmlFor}-hint` : undefined}
          {...childProps("hint")}
        >
          {hint}
        </span>
      )}
      {error !== undefined && (
        <span
          id={htmlFor ? `${htmlFor}-error` : undefined}
          {...childProps("error")}
          role="alert"
        >
          {error}
        </span>
      )}
    </div>
  );
};
