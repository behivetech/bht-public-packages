import { type ReactNode } from "react";
import {
  FormProvider as RHFFormProvider,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";

export interface FormProviderProps<
  TFieldValues extends FieldValues = FieldValues,
> {
  /** The return value of `useForm()` (re-exported from this package) */
  methods: UseFormReturn<TFieldValues>;
  /** Descendants that will consume the form context via `useFormContext()` */
  children: ReactNode;
}

/**
 * Thin wrapper around react-hook-form's `FormProvider`. Import this (and
 * `useForm`, `Controller`, etc.) from this package instead of importing
 * `react-hook-form` directly anywhere else — this is the one place that
 * knows about the underlying form library, so it can be swapped later
 * without touching every consumer.
 */
export const FormProvider = <TFieldValues extends FieldValues = FieldValues>({
  methods,
  children,
}: FormProviderProps<TFieldValues>) => {
  return <RHFFormProvider {...methods}>{children}</RHFFormProvider>;
};
