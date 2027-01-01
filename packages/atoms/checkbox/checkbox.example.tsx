import { useState } from "react";
import { FormField } from "@behivetech/forms.form-field";
import { Checkbox } from "./checkbox.js";

export const BasicCheckbox = () => {
  const [checked, setChecked] = useState(false);
  return (
    <Checkbox
      checked={checked}
      onCheckedChange={(val) => setChecked(val === true)}
    />
  );
};

export const CheckboxWithFormField = () => {
  const [checked, setChecked] = useState(false);
  return (
    <FormField
      label="Accept terms and conditions"
      htmlFor="accept-terms"
      hint="You can withdraw consent at any time."
    >
      <Checkbox
        id="accept-terms"
        checked={checked}
        onCheckedChange={(val) => setChecked(val === true)}
      />
    </FormField>
  );
};

export const CheckboxWithError = () => (
  <FormField
    label="Agree to terms"
    htmlFor="agree"
    error="You must agree to continue"
  >
    <Checkbox id="agree" invalid checked={false} onCheckedChange={() => {}} />
  </FormField>
);

export const IndeterminateCheckbox = () => (
  <Checkbox checked="indeterminate" onCheckedChange={() => {}} />
);

export const DisabledCheckbox = () => (
  <Checkbox disabled checked={false} onCheckedChange={() => {}} />
);

export const RequiredCheckbox = () => {
  const [checked, setChecked] = useState(false);
  return (
    <FormField
      label="I have read the privacy policy"
      htmlFor="privacy"
      required
    >
      <Checkbox
        id="privacy"
        required
        checked={checked}
        onCheckedChange={(val) => setChecked(val === true)}
      />
    </FormField>
  );
};
