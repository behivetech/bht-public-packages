import { FormField } from "@behivetech/forms.form-field";
import { TextField } from "@behivetech/atoms.text-field";
import { Button } from "@behivetech/atoms.button";
import { Form, FormProvider, useForm } from "./index.js";

/** `Form` is a bare `<form>`: an example puts the space between its fields on the element. */
const FORM_LAYOUT = { display: "grid", gap: "1rem" } as const;

interface DemoValues {
  email: string;
}

export const BasicFormProvider = () => {
  const methods = useForm<DemoValues>({ defaultValues: { email: "" } });
  const { register, handleSubmit } = methods;

  return (
    <FormProvider methods={methods}>
      <form onSubmit={handleSubmit((values) => console.log(values))}>
        <FormField label="Email" htmlFor="email">
          <TextField id="email" {...register("email")} />
        </FormField>
      </form>
    </FormProvider>
  );
};

export const BasicForm = () => {
  const methods = useForm<DemoValues>({ defaultValues: { email: "" } });
  const { register } = methods;

  return (
    <Form
      methods={methods}
      onSubmit={(values) => console.log(values)}
      style={FORM_LAYOUT}
    >
      <FormField label="Email" htmlFor="email-form">
        <TextField id="email-form" {...register("email")} />
      </FormField>
      <div>
        <Button type="submit" variant="primary" size="sm">
          Save
        </Button>
      </div>
    </Form>
  );
};
