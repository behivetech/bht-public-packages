import { useState } from "react";
import { FormField } from "@behivetech/forms.form-field";
import { SearchIcon } from "@behivetech/icons.search";
import { TextField } from "./text-field.js";

export const BasicTextField = () => {
  const [value, setValue] = useState("");
  return (
    <TextField
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder="Type here…"
    />
  );
};

export const TextFieldWithFormField = () => (
  <FormField label="Email" htmlFor="email" hint="We'll never share this">
    <TextField id="email" type="email" placeholder="you@example.com" />
  </FormField>
);

export const TextFieldWithError = () => (
  <FormField
    label="Email"
    htmlFor="email-error"
    error="A valid email is required"
  >
    <TextField id="email-error" type="email" invalid />
  </FormField>
);

export const DisabledTextField = () => (
  <TextField disabled value="Can't touch this" />
);

export const SearchTextField = () => {
  const [value, setValue] = useState("");
  return (
    <TextField
      aria-label="Search"
      placeholder="Search…"
      icon={<SearchIcon size="sm" />}
      allowClear
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  );
};

export const ClearableTextField = () => (
  <TextField aria-label="Name" allowClear defaultValue="Ada Lovelace" />
);
