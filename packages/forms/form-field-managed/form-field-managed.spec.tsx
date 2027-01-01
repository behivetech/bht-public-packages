import { useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "@behivetech/atoms.checkbox";
import { Select } from "@behivetech/atoms.select";
import { TextField } from "@behivetech/atoms.text-field";
import { Textarea } from "@behivetech/atoms.textarea";
import { Toggle } from "@behivetech/atoms.toggle";
import {
  Form,
  type UseFormReturn,
  useForm,
} from "@behivetech/forms.form-provider";
import { FormFieldManaged } from "./form-field-managed.js";

interface Values {
  email: string;
  role: string;
  active: boolean;
}

const ROLES = [
  { label: "Admin", value: "admin" },
  { label: "Editor", value: "editor" },
];

/** Renders whichever fields the test needs, reporting submitted values. */
const Harness = ({
  onSubmit,
  children,
  defaultValues,
}: {
  onSubmit: (values: Values) => void;
  children: React.ReactNode;
  defaultValues?: Partial<Values>;
}) => {
  const methods = useForm<Values>({
    defaultValues: { email: "", role: "", active: false, ...defaultValues },
  });

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      {children}
      <button type="submit">Save</button>
    </Form>
  );
};

// These name both type parameters rather than just `Values`. Supplying only the
// first leaves `TName` at its default and widens `field.value` to a union of
// every field in the form; see form-field-managed.type-test.tsx, which is where
// that is enforced, since tsconfig excludes spec files from check-types.
describe("FormFieldManaged", () => {
  it("renders the FormField chrome around the control", () => {
    render(
      <Harness onSubmit={vi.fn()}>
        <FormFieldManaged<Values, "email">
          name="email"
          label="Email"
          hint="Work address"
        >
          {(field) => <TextField {...field} />}
        </FormFieldManaged>
      </Harness>,
    );

    expect(screen.getByText("Email")).toBeTruthy();
    expect(screen.getByText("Work address")).toBeTruthy();
  });

  it("associates the label with the control", () => {
    render(
      <Harness onSubmit={vi.fn()}>
        <FormFieldManaged<Values, "email"> name="email" label="Email">
          {(field) => <TextField {...field} />}
        </FormFieldManaged>
      </Harness>,
    );

    // getByLabelText only resolves when htmlFor matches the control's id.
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });

  it("round-trips a native control's value into onSubmit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Harness onSubmit={onSubmit}>
        <FormFieldManaged<Values, "email"> name="email" label="Email">
          {(field) => <TextField {...field} />}
        </FormFieldManaged>
      </Harness>,
    );

    await user.type(screen.getByLabelText("Email"), "a@b.com");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });
    expect(onSubmit.mock.calls[0][0].email).toBe("a@b.com");
  });

  // The cases below are the reason this package exists: `register` binds
  // nothing on a Radix-backed control and the value silently stays default.
  it("round-trips a Radix Select's value into onSubmit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Harness onSubmit={onSubmit}>
        <FormFieldManaged<Values, "role"> name="role" label="Role">
          {(field) => (
            <Select
              id={field.id}
              name={field.name}
              options={ROLES}
              value={field.value}
              onValueChange={field.onChange}
              placeholder="Pick one"
            />
          )}
        </FormFieldManaged>
      </Harness>,
    );

    await user.click(screen.getByLabelText("Role"));
    await user.click(await screen.findByRole("option", { name: "Editor" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });
    expect(onSubmit.mock.calls[0][0].role).toBe("editor");
  });

  it("round-trips a Radix Toggle's value into onSubmit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Harness onSubmit={onSubmit}>
        <FormFieldManaged<Values, "active"> name="active" label="Active">
          {(field) => (
            <Toggle
              id={field.id}
              name={field.name}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        </FormFieldManaged>
      </Harness>,
    );

    await user.click(screen.getByLabelText("Active"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });
    expect(onSubmit.mock.calls[0][0].active).toBe(true);
  });

  it("surfaces a validation error without the caller passing one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Harness onSubmit={onSubmit}>
        <FormFieldManaged<Values, "email">
          name="email"
          label="Email"
          rules={{ required: "Email is required" }}
        >
          {(field) => <TextField {...field} />}
        </FormFieldManaged>
      </Harness>,
    );

    await user.click(screen.getByRole("button", { name: "Save" }));

    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("Email is required");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("hides the hint once an error is showing", async () => {
    const user = userEvent.setup();
    render(
      <Harness onSubmit={vi.fn()}>
        <FormFieldManaged<Values, "email">
          name="email"
          label="Email"
          hint="Work address"
          rules={{ required: "Email is required" }}
        >
          {(field) => <TextField {...field} />}
        </FormFieldManaged>
      </Harness>,
    );

    expect(screen.getByText("Work address")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Save" }));

    await screen.findByRole("alert");
    expect(screen.queryByText("Work address")).toBeNull();
  });

  it("passes fieldState to the render prop", async () => {
    const user = userEvent.setup();
    render(
      <Harness onSubmit={vi.fn()}>
        <FormFieldManaged<Values, "email">
          name="email"
          label="Email"
          rules={{ required: "Email is required" }}
        >
          {(field, fieldState) => (
            <>
              <TextField {...field} />
              <span data-testid="invalid">{String(fieldState.invalid)}</span>
            </>
          )}
        </FormFieldManaged>
      </Harness>,
    );

    expect(screen.getByTestId("invalid")).toHaveTextContent("false");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.getByTestId("invalid")).toHaveTextContent("true");
    });
  });
});

interface RhfValues {
  agree: boolean;
  active: boolean;
  role: string | undefined;
  name: string;
  bio: string;
}

const RHF_DEFAULTS: RhfValues = {
  agree: false,
  active: false,
  role: "",
  name: "",
  bio: "",
};

/** Hands the live `useForm` methods to the test so it can reset, setValue and setFocus. */
const RhfHarness = ({
  onSubmit,
  onMethods,
  children,
  defaultValues = RHF_DEFAULTS,
}: {
  onSubmit: (values: RhfValues) => void;
  onMethods: (methods: UseFormReturn<RhfValues>) => void;
  children: (methods: UseFormReturn<RhfValues>) => React.ReactNode;
  defaultValues?: RhfValues;
}) => {
  const methods = useForm<RhfValues>({ defaultValues });
  onMethods(methods);

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      {children(methods)}
      <button type="submit">Save</button>
    </Form>
  );
};

const CheckboxField = ({ required }: { required?: boolean }) => (
  <FormFieldManaged<RhfValues, "agree">
    name="agree"
    label="Agree"
    rules={required ? { required: "Required" } : undefined}
  >
    {(field) => (
      <Checkbox
        id={field.id}
        name={field.name}
        ref={field.ref}
        checked={field.value}
        onCheckedChange={field.onChange}
        onBlur={field.onBlur}
      />
    )}
  </FormFieldManaged>
);

const ToggleField = ({ required }: { required?: boolean }) => (
  <FormFieldManaged<RhfValues, "active">
    name="active"
    label="Active"
    rules={required ? { required: "Required" } : undefined}
  >
    {(field) => (
      <Toggle
        id={field.id}
        name={field.name}
        ref={field.ref}
        checked={field.value}
        onCheckedChange={field.onChange}
        onBlur={field.onBlur}
      />
    )}
  </FormFieldManaged>
);

const SelectField = ({ required }: { required?: boolean }) => (
  <FormFieldManaged<RhfValues, "role">
    name="role"
    label="Role"
    rules={required ? { required: "Required" } : undefined}
  >
    {(field) => (
      <Select
        id={field.id}
        name={field.name}
        ref={field.ref}
        options={ROLES}
        value={field.value}
        onValueChange={field.onChange}
        onBlur={field.onBlur}
        placeholder="Pick one"
      />
    )}
  </FormFieldManaged>
);

/** Renders the harness and returns a getter for the latest form methods. */
const setup = (
  children: (methods: UseFormReturn<RhfValues>) => React.ReactNode,
  defaultValues?: RhfValues,
) => {
  const onSubmit = vi.fn();
  let latest: UseFormReturn<RhfValues> | undefined;
  render(
    <RhfHarness
      onSubmit={onSubmit}
      onMethods={(methods) => {
        latest = methods;
      }}
      defaultValues={defaultValues}
    >
      {children}
    </RhfHarness>,
  );
  const methods = () => latest as UseFormReturn<RhfValues>;

  return { methods, onSubmit };
};

const submittedValues = async (onSubmit: ReturnType<typeof vi.fn>) => {
  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalled();
  });

  return onSubmit.mock.calls[0][0] as RhfValues;
};

describe("FormFieldManaged with react-hook-form", () => {
  describe("a user change", () => {
    it("reaches the submitted values and agrees with Radix for Checkbox", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup(() => <CheckboxField />);
      const checkbox = screen.getByRole("checkbox");

      expect(checkbox.className).not.toContain("--checked");
      await user.click(checkbox);

      expect(checkbox).toHaveAttribute("aria-checked", "true");
      expect(checkbox).toHaveAttribute("data-state", "checked");
      expect(checkbox.className).toContain("--checked");
      await user.click(screen.getByRole("button", { name: "Save" }));
      expect((await submittedValues(onSubmit)).agree).toBe(true);
    });

    it("reaches the submitted values and agrees with Radix for Toggle", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup(() => <ToggleField />);
      const toggle = screen.getByRole("switch");

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-checked", "true");
      expect(toggle).toHaveAttribute("data-state", "checked");
      expect(toggle.className).toContain("--checked");
      await user.click(screen.getByRole("button", { name: "Save" }));
      expect((await submittedValues(onSubmit)).active).toBe(true);
    });

    it("reaches the submitted values and agrees with Radix for Select", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup(() => <SelectField />);
      const trigger = screen.getByRole("combobox");

      expect(trigger).toHaveAttribute("data-placeholder");
      expect(trigger.className).toContain("--placeholder");
      await user.click(trigger);
      await user.click(await screen.findByRole("option", { name: "Editor" }));

      expect(trigger).not.toHaveAttribute("data-placeholder");
      expect(trigger.className).not.toContain("--placeholder");
      await user.click(screen.getByRole("button", { name: "Save" }));
      expect((await submittedValues(onSubmit)).role).toBe("editor");
    });
  });

  describe("reset()", () => {
    it("returns Checkbox and Toggle to false, modifier and Radix together", async () => {
      const user = userEvent.setup();
      const { methods } = setup(() => (
        <>
          <CheckboxField />
          <ToggleField />
        </>
      ));
      const checkbox = screen.getByRole("checkbox");
      const toggle = screen.getByRole("switch");

      await user.click(checkbox);
      await user.click(toggle);
      expect(checkbox.className).toContain("--checked");
      expect(toggle.className).toContain("--checked");

      act(() => methods().reset());

      await waitFor(() => {
        expect(checkbox).toHaveAttribute("aria-checked", "false");
      });
      expect(checkbox).toHaveAttribute("data-state", "unchecked");
      expect(checkbox.className).not.toContain("--checked");
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(toggle).toHaveAttribute("data-state", "unchecked");
      expect(toggle.className).not.toContain("--checked");
    });

    it.each([
      ["an empty string", ""],
      ["undefined", undefined],
    ])(
      "returns Select to the placeholder when reset to %s",
      async (_label, resetTo) => {
        const user = userEvent.setup();
        const { methods } = setup(() => <SelectField />);
        const trigger = screen.getByRole("combobox");

        await user.click(trigger);
        await user.click(await screen.findByRole("option", { name: "Admin" }));
        expect(trigger.className).not.toContain("--placeholder");

        act(() => methods().reset({ ...RHF_DEFAULTS, role: resetTo }));

        await waitFor(() => {
          expect(trigger).toHaveAttribute("data-placeholder");
        });
        expect(trigger.className).toContain("--placeholder");
      },
    );

    it("returns Select to a non-empty default", async () => {
      const user = userEvent.setup();
      const { methods } = setup(() => <SelectField />, {
        ...RHF_DEFAULTS,
        role: "admin",
      });
      const trigger = screen.getByRole("combobox");

      expect(trigger.className).not.toContain("--placeholder");
      await user.click(trigger);
      await user.click(await screen.findByRole("option", { name: "Editor" }));
      expect(trigger).toHaveTextContent("Editor");

      act(() => methods().reset());

      await waitFor(() => {
        expect(trigger).toHaveTextContent("Admin");
      });
      expect(trigger.className).not.toContain("--placeholder");
    });
  });

  describe("setValue()", () => {
    it("moves the modifiers when the value is set from outside", async () => {
      const { methods } = setup(() => (
        <>
          <CheckboxField />
          <ToggleField />
          <SelectField />
        </>
      ));
      const checkbox = screen.getByRole("checkbox");
      const toggle = screen.getByRole("switch");
      const trigger = screen.getByRole("combobox");

      act(() => {
        methods().setValue("agree", true);
        methods().setValue("active", true);
        methods().setValue("role", "editor");
      });

      await waitFor(() => {
        expect(checkbox.className).toContain("--checked");
      });
      expect(checkbox).toHaveAttribute("aria-checked", "true");
      expect(toggle.className).toContain("--checked");
      expect(toggle).toHaveAttribute("data-state", "checked");
      expect(trigger.className).not.toContain("--placeholder");
      expect(trigger).toHaveTextContent("Editor");

      act(() => {
        methods().setValue("agree", false);
        methods().setValue("active", false);
        methods().setValue("role", "");
      });

      await waitFor(() => {
        expect(checkbox.className).not.toContain("--checked");
      });
      expect(toggle.className).not.toContain("--checked");
      expect(trigger.className).toContain("--placeholder");
    });
  });

  describe("the ref", () => {
    it("moves focus to a failing Checkbox on submit", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup(() => <CheckboxField required />);

      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => {
        expect(screen.getByRole("checkbox")).toHaveFocus();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("moves focus to a failing Toggle on submit", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup(() => <ToggleField required />);

      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => {
        expect(screen.getByRole("switch")).toHaveFocus();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("moves focus to a failing Select trigger on submit", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup(() => <SelectField required />);

      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => {
        expect(screen.getByRole("combobox")).toHaveFocus();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    // RHF defers the focus call with a setTimeout, so each assertion waits.
    it("focuses each control through setFocus(name)", async () => {
      const { methods } = setup(() => (
        <>
          <CheckboxField />
          <ToggleField />
          <SelectField />
        </>
      ));

      act(() => methods().setFocus("agree"));
      await waitFor(() => {
        expect(screen.getByRole("checkbox")).toHaveFocus();
      });
      act(() => methods().setFocus("active"));
      await waitFor(() => {
        expect(screen.getByRole("switch")).toHaveFocus();
      });
      act(() => methods().setFocus("role"));
      await waitFor(() => {
        expect(screen.getByRole("combobox")).toHaveFocus();
      });
    });
  });

  describe("register on TextField and Textarea", () => {
    const RegisteredFields = ({
      methods,
    }: {
      methods: UseFormReturn<RhfValues>;
    }) => {
      const { errors } = methods.formState;

      return (
        <>
          <TextField
            aria-label="Name"
            aria-invalid={errors.name ? "true" : undefined}
            {...methods.register("name", { required: "Required" })}
          />
          <Textarea
            aria-label="Bio"
            aria-invalid={errors.bio ? "true" : undefined}
            {...methods.register("bio", { required: "Required" })}
          />
        </>
      );
    };

    it("reaches the submitted values when typed into", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup((methods) => (
        <RegisteredFields methods={methods} />
      ));

      await user.type(screen.getByLabelText("Name"), "Ada");
      await user.type(screen.getByLabelText("Bio"), "Maths");
      await user.click(screen.getByRole("button", { name: "Save" }));

      const values = await submittedValues(onSubmit);
      expect(values.name).toBe("Ada");
      expect(values.bio).toBe("Maths");
    });

    it("clears the DOM value on reset()", async () => {
      const user = userEvent.setup();
      const { methods } = setup((m) => <RegisteredFields methods={m} />);
      const input = screen.getByLabelText("Name");
      const area = screen.getByLabelText("Bio");

      await user.type(input, "Ada");
      await user.type(area, "Maths");
      act(() => methods().reset());

      await waitFor(() => {
        expect(input).toHaveValue("");
      });
      expect(area).toHaveValue("");
    });

    it("focuses the first failing field and sets --invalid", async () => {
      const user = userEvent.setup();
      const { onSubmit } = setup((methods) => (
        <RegisteredFields methods={methods} />
      ));
      const input = screen.getByLabelText("Name");
      const area = screen.getByLabelText("Bio");

      expect(input.className).not.toContain("--invalid");
      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input.className).toContain("--invalid");
      expect(area).toHaveAttribute("aria-invalid", "true");
      expect(area.className).toContain("--invalid");
      expect(onSubmit).not.toHaveBeenCalled();

      await user.type(input, "Ada");
      await user.type(area, "Maths");
      await user.click(screen.getByRole("button", { name: "Save" }));
      await submittedValues(onSubmit);
      expect(input.className).not.toContain("--invalid");
      expect(area.className).not.toContain("--invalid");
    });

    it("focuses the Textarea through setFocus(name)", async () => {
      const { methods } = setup((m) => <RegisteredFields methods={m} />);

      act(() => methods().setFocus("bio"));

      await waitFor(() => {
        expect(screen.getByLabelText("Bio")).toHaveFocus();
      });
    });
  });
});

/** The modifier on a control's root must always say what Radix's attribute says. */
const expectChecked = (el: HTMLElement, checked: boolean) => {
  expect(el).toHaveAttribute("aria-checked", String(checked));
  expect(el.className.includes("--checked")).toBe(checked);
};

describe("state staying in sync", () => {
  it("follows a native form reset for uncontrolled Checkbox, Toggle and Select", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <Checkbox aria-label="Agree" name="agree" defaultChecked />
        <Toggle aria-label="Active" name="active" />
        <Select
          aria-label="Role"
          name="role"
          options={ROLES}
          defaultValue="admin"
        />
        <button type="reset">Reset</button>
      </form>,
    );
    const checkbox = screen.getByRole("checkbox");
    const toggle = screen.getByRole("switch");
    const trigger = screen.getByRole("combobox");
    const nativeSelect = container.querySelector("select") as HTMLSelectElement;

    await user.click(checkbox);
    await user.click(toggle);
    await user.click(trigger);
    await user.click(await screen.findByRole("option", { name: "Editor" }));
    expectChecked(checkbox, false);
    expectChecked(toggle, true);
    expect(nativeSelect.value).toBe("editor");

    await user.click(screen.getByRole("button", { name: "Reset" }));

    await waitFor(() => {
      expectChecked(checkbox, true);
    });
    expectChecked(toggle, false);
    expect(
      container.querySelector<HTMLInputElement>('input[name="agree"]')?.checked,
    ).toBe(true);
    expect(
      container.querySelector<HTMLInputElement>('input[name="active"]')
        ?.checked,
    ).toBe(false);
    await waitFor(() => {
      expect(nativeSelect.value).toBe("admin");
    });
    expect(trigger).toHaveTextContent("Admin");
    expect(trigger.className).not.toContain("--placeholder");
  });

  it("goes back to the reloaded defaults after reset(newDefaults) then reset()", async () => {
    const user = userEvent.setup();
    const { methods } = setup(() => (
      <>
        <CheckboxField />
        <ToggleField />
        <SelectField />
      </>
    ));
    const checkbox = screen.getByRole("checkbox");
    const toggle = screen.getByRole("switch");
    const trigger = screen.getByRole("combobox");
    const loaded: RhfValues = {
      ...RHF_DEFAULTS,
      agree: true,
      active: true,
      role: "editor",
    };

    act(() => methods().reset(loaded));
    await waitFor(() => {
      expectChecked(checkbox, true);
    });
    expectChecked(toggle, true);
    expect(trigger).toHaveTextContent("Editor");
    expect(trigger.className).not.toContain("--placeholder");

    await user.click(checkbox);
    await user.click(toggle);
    await user.click(trigger);
    await user.click(await screen.findByRole("option", { name: "Admin" }));
    expectChecked(checkbox, false);
    expectChecked(toggle, false);

    act(() => methods().reset());

    await waitFor(() => {
      expectChecked(checkbox, true);
    });
    expectChecked(toggle, true);
    expect(trigger).toHaveTextContent("Editor");
    expect(trigger.className).not.toContain("--placeholder");
  });

  describe("controlled to undefined to controlled", () => {
    const Switcher = ({ checked }: { checked: boolean | undefined }) => (
      <>
        <Checkbox aria-label="Agree" checked={checked} />
        <Toggle aria-label="Active" checked={checked} />
      </>
    );

    const Wrapper = () => {
      const [checked, setChecked] = useState<boolean | undefined>(true);

      return (
        <>
          <Switcher checked={checked} />
          <button type="button" onClick={() => setChecked(true)}>
            on
          </button>
          <button type="button" onClick={() => setChecked(false)}>
            off
          </button>
          <button type="button" onClick={() => setChecked(undefined)}>
            clear
          </button>
        </>
      );
    };

    it("keeps the modifier equal to aria-checked at every step", async () => {
      const user = userEvent.setup();
      render(<Wrapper />);
      const checkbox = screen.getByRole("checkbox");
      const toggle = screen.getByRole("switch");
      const expectBoth = () => {
        [checkbox, toggle].forEach((el) => {
          expect(el.className.includes("--checked")).toBe(
            el.getAttribute("aria-checked") === "true",
          );
        });
      };

      expectChecked(checkbox, true);
      expectChecked(toggle, true);
      await user.click(screen.getByRole("button", { name: "clear" }));
      expectBoth();
      await user.click(screen.getByRole("button", { name: "off" }));
      expectChecked(checkbox, false);
      expectChecked(toggle, false);
      await user.click(screen.getByRole("button", { name: "on" }));
      expectChecked(checkbox, true);
      expectChecked(toggle, true);
      await user.click(screen.getByRole("button", { name: "clear" }));
      expectBoth();
      await user.click(screen.getByRole("button", { name: "on" }));
      expectChecked(checkbox, true);
      expectChecked(toggle, true);
    });
  });
});
