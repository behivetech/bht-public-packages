import { useForm } from "@behivetech/forms.form-provider";
import { FormFieldManaged } from "./form-field-managed.js";

/**
 * Compile-time coverage for the render prop's `value` narrowing.
 *
 * This lives outside the spec file on purpose: `tsconfig.json` excludes
 * `**\/*.spec.*`, so nothing in the specs is type-checked and a widening
 * regression there would surface only in a consumer's build — which is how
 * `field.value` shipped as a union of every field type in the form. `tsc
 * --noEmit` covers this file, so the narrowing is enforced by `check-types`.
 *
 * Nothing here runs; it only has to compile.
 */

interface Values {
  email: string;
  active: boolean;
}

/** Fails to compile if `field.value` is wider than `string`. */
const expectString = (value: string) => value;

// Both type arguments supplied: `TName` narrows `value` to that field's type.
export const ExplicitBothArgs = () => (
  <FormFieldManaged<Values, "email"> name="email" label="Email">
    {(field) => <span>{expectString(field.value)}</span>}
  </FormFieldManaged>
);

// `control` supplied: both parameters infer, nothing written by hand.
export const InferredFromControl = () => {
  const methods = useForm<Values>({
    defaultValues: { email: "", active: false },
  });

  return (
    <FormFieldManaged control={methods.control} name="email" label="Email">
      {(field) => <span>{expectString(field.value)}</span>}
    </FormFieldManaged>
  );
};

// The boolean field narrows the same way, so a mismatch is still caught.
export const NarrowsBooleanField = () => (
  <FormFieldManaged<Values, "active"> name="active" label="Active">
    {(field) => <input type="checkbox" checked={field.value} readOnly />}
  </FormFieldManaged>
);

/**
 * Supplying only `TFieldValues` leaves `TName` at its default, so `value` stays
 * the union — TypeScript stops inferring the remaining parameters as soon as
 * one is given explicitly. This is a language rule, not something the component
 * can type its way around, which is why the docstring steers callers to
 * `control` or to naming both arguments.
 *
 * The expected error is the guard: if a future TypeScript infers partial type
 * arguments, this line stops erroring and the comment above needs revisiting.
 */
export const PartialArgsStillWiden = () => (
  <FormFieldManaged<Values> name="email" label="Email">
    {/* @ts-expect-error `value` is `string | boolean` when `TName` defaults */}
    {(field) => <span>{expectString(field.value)}</span>}
  </FormFieldManaged>
);
