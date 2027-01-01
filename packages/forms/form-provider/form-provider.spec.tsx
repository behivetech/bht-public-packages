import { render, screen, renderHook } from "@testing-library/react";
import { FormProvider, useForm, useFormContext } from "./index.js";

function Consumer() {
  const { register } = useFormContext();
  return <input {...register("email")} placeholder="email" />;
}

describe("FormProvider", () => {
  it("renders children", () => {
    const { result } = renderHook(() => useForm());
    render(
      <FormProvider methods={result.current}>
        <span>Hello</span>
      </FormProvider>,
    );
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("makes form methods available to descendants via useFormContext", () => {
    const { result } = renderHook(() => useForm());
    render(
      <FormProvider methods={result.current}>
        <Consumer />
      </FormProvider>,
    );
    expect(screen.getByPlaceholderText("email")).toBeTruthy();
  });
});
