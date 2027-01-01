import { Button } from "@behivetech/atoms.button";
import { Select } from "@behivetech/atoms.select";
import { TextField } from "@behivetech/atoms.text-field";
import { Toggle } from "@behivetech/atoms.toggle";
import { Form, useForm } from "@behivetech/forms.form-provider";
import { FormFieldManaged } from "./form-field-managed.js";

/** `Form` is a bare `<form>`: an example puts the space between its fields on the element. */
const FORM_LAYOUT = { display: "grid", gap: "1rem" } as const;

interface DemoValues {
  email: string;
  role: string;
  active: boolean;
}

const ROLES = [
  { label: "Admin", value: "admin" },
  { label: "Editor", value: "editor" },
];

/**
 * One managed form covering both integration shapes: a native control, where
 * the field spreads straight on, and two Radix controls, where the caller maps
 * the one prop that differs.
 *
 * Each field passes `control` rather than naming type parameters. That is the
 * shape worth copying: it infers both parameters, so `field.value` is the type
 * of that one field and needs no cast. Reading `control` from context instead
 * works too, but then the field type has to be named — `<FormFieldManaged<
 * DemoValues, "email">` — because supplying one type argument stops TypeScript
 * inferring the other.
 *
 * The render prop's second argument is the field's state: each control takes
 * `invalid` from it, so a field that fails its rule shows the error color and
 * is announced as invalid, beside the message the field prints.
 */
export const ManagedForm = () => {
  const methods = useForm<DemoValues>({
    defaultValues: { email: "", role: "", active: false },
  });

  return (
    <Form
      methods={methods}
      onSubmit={(values) => console.log(values)}
      style={FORM_LAYOUT}
    >
      <FormFieldManaged
        control={methods.control}
        name="email"
        label="Email"
        hint="We only use this for sign-in"
        required
        rules={{ required: "Email is required" }}
      >
        {(field, fieldState) => (
          <TextField {...field} type="email" invalid={fieldState.invalid} />
        )}
      </FormFieldManaged>

      <FormFieldManaged
        control={methods.control}
        name="role"
        label="Role"
        rules={{ required: "Pick a role" }}
      >
        {(field, fieldState) => (
          <Select
            id={field.id}
            name={field.name}
            options={ROLES}
            value={field.value}
            onValueChange={field.onChange}
            placeholder="Pick one"
            invalid={fieldState.invalid}
          />
        )}
      </FormFieldManaged>

      <FormFieldManaged control={methods.control} name="active" label="Active">
        {(field) => (
          <Toggle
            id={field.id}
            name={field.name}
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      </FormFieldManaged>

      <div>
        <Button type="submit" variant="primary" size="sm">
          Save
        </Button>
      </div>
    </Form>
  );
};
