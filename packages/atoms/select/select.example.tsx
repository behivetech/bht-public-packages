import { useState } from "react";
import { FormField } from "@behivetech/forms.form-field";
import { Select } from "./select.js";

const colorOptions = [
  { label: "Red", value: "red" },
  { label: "Green", value: "green" },
  { label: "Blue", value: "blue" },
];

const roleOptions = [
  { label: "Admin", value: "admin" },
  { label: "Editor", value: "editor" },
  { label: "Viewer", value: "viewer" },
  { label: "Guest (disabled)", value: "guest", disabled: true },
];

export const BasicSelect = () => {
  const [value, setValue] = useState("");
  return (
    <Select
      aria-label="Color"
      placeholder="Choose a color"
      options={colorOptions}
      value={value}
      onValueChange={setValue}
    />
  );
};

export const SelectWithFormField = () => {
  const [value, setValue] = useState("");
  return (
    <FormField
      label="Role"
      htmlFor="role"
      hint="Determines what the user can access."
    >
      <Select
        id="role"
        placeholder="Select a role"
        options={roleOptions}
        value={value}
        onValueChange={setValue}
      />
    </FormField>
  );
};

export const SelectWithError = () => (
  <FormField label="Status" htmlFor="status" error="Please select a status.">
    <Select
      id="status"
      invalid
      placeholder="Select status"
      options={colorOptions}
    />
  </FormField>
);

export const DisabledSelect = () => (
  <Select aria-label="Color" disabled options={colorOptions} value="red" />
);

const Swatch = ({ colors }: { colors: string[] }) => (
  <svg viewBox="0 0 24 8" width="24" height="8" aria-hidden="true">
    {colors.map((color, index) => (
      <rect key={color} x={index * 8} width="8" height="8" fill={color} />
    ))}
  </svg>
);

const themeOptions = [
  {
    label: "Brand colors",
    value: "brand",
    swatch: (
      <Swatch
        colors={[
          "var(--md-sys-color-primary)",
          "var(--md-sys-color-secondary)",
          "var(--md-sys-color-tertiary)",
        ]}
      />
    ),
  },
  {
    label: "Quiet",
    value: "quiet",
    swatch: (
      <Swatch
        colors={[
          "var(--md-sys-color-surface-container-high)",
          "var(--md-sys-color-outline)",
          "var(--md-sys-color-on-surface-variant)",
        ]}
      />
    ),
  },
  { label: "No swatch", value: "none" },
];

/** An option can carry a `swatch` shown before its label, in the popup and in the trigger once chosen. It is decoration, so the label names the option. */
export const SelectWithSwatch = () => {
  const [value, setValue] = useState("brand");
  return (
    <FormField label="Theme" htmlFor="theme">
      <Select
        id="theme"
        options={themeOptions}
        value={value}
        onValueChange={setValue}
      />
    </FormField>
  );
};
