import { render, screen, renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Form, useForm, useFormContext } from "./index.js";

function Consumer() {
  const { register } = useFormContext();
  return <input {...register("email")} placeholder="email" />;
}

describe("Form", () => {
  it("renders children", () => {
    const { result } = renderHook(() => useForm());
    render(
      <Form methods={result.current} onSubmit={() => {}}>
        <span>Hello</span>
      </Form>,
    );
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("makes form methods available to descendants via FormProvider", () => {
    const { result } = renderHook(() => useForm());
    render(
      <Form methods={result.current} onSubmit={() => {}}>
        <Consumer />
      </Form>,
    );
    expect(screen.getByPlaceholderText("email")).toBeTruthy();
  });

  it("calls onSubmit with the form values when submitted", async () => {
    const handleSubmit = vi.fn();
    const { result } = renderHook(() =>
      useForm({ defaultValues: { email: "a@b.com" } }),
    );
    render(
      <Form methods={result.current} onSubmit={handleSubmit}>
        <Consumer />
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(handleSubmit).toHaveBeenCalledWith(
      { email: "a@b.com" },
      expect.anything(),
    );
  });
});
