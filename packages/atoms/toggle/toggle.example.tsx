import { useState } from "react";
import { FormField } from "@behivetech/forms.form-field";
import { Toggle } from "./toggle.js";

export const BasicToggle = () => {
  const [checked, setChecked] = useState(false);
  return <Toggle checked={checked} onCheckedChange={setChecked} />;
};

export const ToggleWithFormField = () => {
  const [checked, setChecked] = useState(false);
  return (
    <FormField
      label="Dark mode"
      htmlFor="dark-mode"
      hint="Switch between light and dark color themes"
    >
      <Toggle id="dark-mode" checked={checked} onCheckedChange={setChecked} />
    </FormField>
  );
};

export const ToggleWithError = () => (
  <FormField
    label="Required setting"
    htmlFor="required-setting"
    error="This setting must be enabled"
  >
    <Toggle
      id="required-setting"
      invalid
      checked={false}
      onCheckedChange={() => {}}
    />
  </FormField>
);

export const DisabledToggle = () => (
  <Toggle disabled checked={false} onCheckedChange={() => {}} />
);
