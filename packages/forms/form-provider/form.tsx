import { type FormHTMLAttributes, type ReactNode } from "react";
import {
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn,
} from "react-hook-form";
import { FormProvider } from "./form-provider.js";

export interface FormProps<
  TFieldValues extends FieldValues = FieldValues,
> extends Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit"> {
  /** The return value of `useForm()` */
  methods: UseFormReturn<TFieldValues>;
  /** Called with the validated values when the form is submitted */
  onSubmit: SubmitHandler<TFieldValues>;
  /** Form content, typically FormField-wrapped controls */
  children: ReactNode;
}

/**
 * Convenience wrapper for the common case: a `<form>` whose submit is wired
 * to react-hook-form's `handleSubmit`, with `FormProvider` already applied
 * so descendants can use `useFormContext()`. For editing UIs with no submit
 * moment (live/instant field-by-field updates), use the bare atoms +
 * `FormField` instead — this component assumes a real submit action exists.
 */
export const Form = <TFieldValues extends FieldValues = FieldValues>({
  methods,
  onSubmit,
  children,
  ...rest
}: FormProps<TFieldValues>) => {
  return (
    <FormProvider methods={methods}>
      <form {...rest} onSubmit={methods.handleSubmit(onSubmit)}>
        {children}
      </form>
    </FormProvider>
  );
};
