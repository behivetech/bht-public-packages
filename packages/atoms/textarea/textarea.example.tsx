import { FormField } from "@behivetech/forms.form-field";
import { Textarea } from "./textarea.js";

export const BasicTextarea = () => (
  <Textarea placeholder="Type your message..." />
);

export const TextareaWithFormField = () => (
  <FormField label="Bio" htmlFor="bio" hint="Max 200 characters.">
    <Textarea id="bio" rows={3} />
  </FormField>
);

export const TextareaWithError = () => (
  <FormField
    label="Description"
    htmlFor="description"
    error="Description is required."
  >
    <Textarea id="description" invalid />
  </FormField>
);

export const DisabledTextarea = () => (
  <Textarea disabled value="Cannot edit this" onChange={() => {}} />
);
