# FormProvider

The single place `react-hook-form` is imported directly in this repo. Everything else should import form state/control from here instead of `react-hook-form` — that keeps the underlying library swappable from one spot later.

Re-exports: `FormProvider` (thin wrapper around RHF's own `FormProvider`), `Form` (convenience `<form>` wired to `handleSubmit`, with `FormProvider` already applied), `useForm`, `useFormContext`, `useController`, `useFormState`, `useWatch`, `Controller`, plus the common RHF types (`UseFormReturn`, `FieldValues`, `SubmitHandler`, `Control`, `FieldErrors`, ...).

## Usage

The common case — a form with a real submit action — use `Form`:

```jsx
import { Form, useForm } from "@behivetech/forms.form-provider";
import { FormField } from "@behivetech/forms.form-field";
import { TextField } from "@behivetech/atoms.text-field";
import { Button } from "@behivetech/atoms.button";

function MyForm() {
  const methods = useForm({ defaultValues: { email: "" } });
  const { register } = methods;

  return (
    <Form
      methods={methods}
      onSubmit={(values) => console.log(values)}
      style={{ display: "grid", gap: "1rem" }}
    >
      <FormField label="Email" htmlFor="email">
        <TextField id="email" {...register("email")} />
      </FormField>
      <div>
        <Button type="submit">Save</Button>
      </div>
    </Form>
  );
}
```

If you need the raw `<form>` element for something `Form` doesn't cover, use `FormProvider` + `handleSubmit` directly:

```jsx
import { FormProvider, useForm } from "@behivetech/forms.form-provider";
import { TextField } from "@behivetech/atoms.text-field";
import { Button } from "@behivetech/atoms.button";

function Example() {
  const methods = useForm({ defaultValues: { name: "" } });
  const onSubmit = (values) => alert(JSON.stringify(values));
  return (
    <FormProvider methods={methods}>
      <form
        onSubmit={methods.handleSubmit(onSubmit)}
        style={{ display: "grid", gap: "1rem" }}
      >
        <TextField {...methods.register("name")} placeholder="Name" />
        <div>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </FormProvider>
  );
}
```

**Not every input needs this.** `TextField`, `Checkbox`, etc. all work standalone with plain `useState` for simple one-off cases, and UI with no real submit moment — live/instant field-by-field editing, for example — should just use the bare atoms + `FormField` for layout, not `Form`/`useForm`. Reach for this package when you actually need multi-field form state, validation, or a real submit action.
