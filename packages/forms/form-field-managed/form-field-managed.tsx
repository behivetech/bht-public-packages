import { type ReactNode, useId } from "react";
import { FormField, type FormFieldProps } from "@behivetech/forms.form-field";
import {
  useController,
  type Control,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  type RegisterOptions,
} from "@behivetech/forms.form-provider";

/**
 * What the render prop receives: the wired field plus its `id`.
 *
 * `TName` is threaded through to `ControllerRenderProps` rather than left at its
 * default. Without it `value` widens to the union of every field type in the
 * form, so a call site spreading onto a `TextField` has to assert
 * `value as string` — an assertion that keeps compiling if the field later
 * changes type, which is the mistake the generic exists to catch.
 */
export type ManagedField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = ControllerRenderProps<TFieldValues, TName> & {
  /** Matches the label's `htmlFor`; spread onto the control or pass explicitly */
  id: string;
};

export interface FormFieldManagedProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<FormFieldProps, "children" | "error" | "htmlFor"> {
  /** Field path in the form values; infers the field's value type */
  name: TName;
  /** Form control; falls back to the surrounding `useFormContext()` when omitted */
  control?: Control<TFieldValues>;
  /** Validation rules passed through to react-hook-form */
  rules?: RegisterOptions<TFieldValues, TName>;
  /** Renders the control from the wired field */
  children: (
    field: ManagedField<TFieldValues, TName>,
    fieldState: ControllerFieldState,
  ) => ReactNode;
}

/**
 * `FormField` with its react-hook-form wiring already done: the control's
 * value/onChange/onBlur/ref, the label association, and the error message.
 *
 * Uses `useController` rather than `register` because `register` only works on
 * controls that render a native input. `TextField` and `Textarea` do;
 * `Checkbox`, `Toggle` and `Select` are Radix-backed, where the ref would land
 * on the trigger button and the change callback is `onCheckedChange` /
 * `onValueChange`, so `register` binds nothing and the field silently keeps its
 * default. `useController` works for all of them.
 *
 * The control is supplied through a render prop rather than cloned, because the
 * prop a control listens on is the one thing that genuinely differs between
 * them — worth seeing at the call site, and impossible to type if hidden.
 *
 * Pass `control` and both type parameters infer, so `field.value` is the type
 * of that one field and spreads onto a control without a cast:
 *
 * ```tsx
 * <FormFieldManaged control={methods.control} name="email" label="Email">
 *   {(field) => <TextField {...field} />}
 * </FormFieldManaged>
 * ```
 *
 * Taking `control` from context instead means naming both parameters. Supplying
 * only the first — `<FormFieldManaged<Values> name="email">` — leaves `TName` at
 * its default and widens `field.value` to a union of every field in the form,
 * because TypeScript stops inferring the rest once any type argument is given
 * explicitly:
 *
 * ```tsx
 * <FormFieldManaged<Values, "email"> name="email" label="Email">
 *   {(field) => <TextField {...field} />}
 * </FormFieldManaged>
 * ```
 */
export const FormFieldManaged = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  control,
  rules,
  children,
  ...fieldProps
}: FormFieldManagedProps<TFieldValues, TName>) => {
  const id = useId();
  const { field, fieldState } = useController<TFieldValues, TName>({
    name,
    control,
    rules,
  });

  return (
    <FormField {...fieldProps} htmlFor={id} error={fieldState.error?.message}>
      {children({ ...field, id }, fieldState)}
    </FormField>
  );
};
