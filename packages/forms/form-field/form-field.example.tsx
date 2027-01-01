import { FormField } from "./form-field.js";

export const BasicFormField = () => (
  <FormField label="Email" htmlFor="email">
    <input id="email" type="email" />
  </FormField>
);

export const RequiredFormField = () => (
  <FormField label="Email" htmlFor="email-required" required>
    <input id="email-required" type="email" />
  </FormField>
);

export const FormFieldWithHint = () => (
  <FormField label="Email" htmlFor="email-hint" hint="We'll never share this">
    <input id="email-hint" type="email" />
  </FormField>
);

export const FormFieldWithError = () => (
  <FormField
    label="Email"
    htmlFor="email-error"
    error="A valid email is required"
  >
    <input id="email-error" type="email" />
  </FormField>
);
